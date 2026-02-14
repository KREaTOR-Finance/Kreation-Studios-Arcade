import type { Express } from "express";
import { randomInt } from "node:crypto";

import type { SessionRuntime, SessionSource } from "../engine/models.js";
import { createSession } from "../engine/sessionEngine.js";
import { getPlayerRef, requirePlayerRef } from "../middleware/playerRef.js";
import { issuePlayToken } from "../security/playTokens.js";
import type { EntitlementsStore } from "../sessions/entitlementsStore.js";
import type { CreditsStore } from "../credits/store.js";
import type { ReceiptsStore } from "../ledger/receiptsStore.js";
import type { AnalyticsStore } from "../analytics/store.js";
import type { RateLimiter } from "../security/rateLimiter.js";

type SessionPhase = "LIVE" | "FINAL_COMMIT_WARNING" | "CLOSING" | "ENDED";

function derivePhase(session: SessionRuntime, now: number): SessionPhase {
  if (now >= session.endTimeMs) return "ENDED";
  if (now >= session.closingTimeMs) return "CLOSING";
  if (now >= session.closingTimeMs - 30_000) return "FINAL_COMMIT_WARNING";
  return "LIVE";
}

export function registerSessionRoutes(app: Express, args: {
  sessions: Map<string, SessionRuntime>;
  entitlements: EntitlementsStore;
  credits: CreditsStore;
  receipts?: ReceiptsStore;
  analytics?: AnalyticsStore;
  limiter?: RateLimiter;
  playTokenTtlMs?: number;
  resumeGraceMs?: number;
  onSessionCreated?: (session: SessionRuntime) => void;
}) {
  const { sessions, entitlements, credits, receipts, analytics, limiter, onSessionCreated } = args;
  const fallbackTtl = 60 * 60 * 1000;
  const envTtl = Number(process.env.PLAY_TOKEN_TTL_MS ?? fallbackTtl);
  const playTokenTtlMs = Number.isFinite(args.playTokenTtlMs)
    ? args.playTokenTtlMs!
    : (Number.isFinite(envTtl) ? envTtl : fallbackTtl);
  const resumeGraceMs = Number.isFinite(args.resumeGraceMs)
    ? args.resumeGraceMs!
    : Number(process.env.SESSION_RESUME_GRACE_MS ?? 10 * 60_000);

  app.get("/api/sessions/active", requirePlayerRef, async (req, res) => {
    const playerRef = getPlayerRef(req);
    const now = Date.now();
    const items = await entitlements.list(playerRef);
    const active = items
      .filter((ent) => ent.expiresAt > now)
      .map((ent) => {
        const session = sessions.get(ent.sessionId);
        if (!session) return null;
        const phase = derivePhase(session, now);
        if (phase === "ENDED") return null;
        return {
          sessionId: ent.sessionId,
          mode: ent.mode,
          phase,
          assetName: session.assetName,
          price: session.price,
          tickIndex: session.tickIndex,
          activePlayers: session.activePlayers,
          endTimeMs: session.endTimeMs,
          closingTimeMs: session.closingTimeMs,
          createdAt: ent.createdAt,
          lastSeenAt: ent.lastSeenAt,
          expiresAt: ent.expiresAt
        };
      })
      .filter(Boolean);
    return res.json(active);
  });

  app.post("/api/sessions/:sessionId/resume", requirePlayerRef, async (req, res) => {
    const playerRef = getPlayerRef(req);
    const sessionId = req.params.sessionId;
    const session = sessions.get(sessionId);
    if (!session) return res.status(404).json({ error: "SESSION_NOT_FOUND" });

    const now = Date.now();
    const ent = await entitlements.get(playerRef, sessionId);
    if (!ent || ent.expiresAt <= now) {
      if (ent) await entitlements.remove(playerRef, sessionId);
      return res.status(404).json({ error: "SESSION_NOT_ACTIVE" });
    }

    const phase = derivePhase(session, now);
    if (phase === "ENDED") {
      await entitlements.remove(playerRef, sessionId);
      return res.status(409).json({ error: "SESSION_ENDED" });
    }

    const updated = await entitlements.upsert({
      ...ent,
      lastSeenAt: now,
      expiresAt: session.endTimeMs + resumeGraceMs
    });

    const token = updated.mode === "play"
      ? issuePlayToken(playerRef, sessionId, playTokenTtlMs)
      : null;

    return res.json({
      join: updated.mode,
      sessionId,
      phase,
      playToken: token?.token ?? undefined,
      playTokenExpiresAt: token?.expiresAt ?? undefined
    });
  });

  app.post("/api/sessions/:sessionId/leave", requirePlayerRef, async (req, res) => {
    const playerRef = getPlayerRef(req);
    const sessionId = req.params.sessionId;
    await entitlements.remove(playerRef, sessionId);
    return res.json({ ok: true });
  });

  // Create a new user-created session
  app.post("/api/sessions/create", requirePlayerRef, async (req, res) => {
    const playerRef = getPlayerRef(req);

    if (limiter && !limiter.allow(`create_session:${playerRef}`, 3, 60_000)) {
      return res.status(429).json({ error: "RATE_LIMITED" });
    }

    const { assetName, creatorShoutout, durationMultiplier = 1 } = req.body;

    // Validate asset name
    if (!assetName || typeof assetName !== "string" || assetName.trim().length === 0) {
      return res.status(400).json({ error: "INVALID_ASSET_NAME" });
    }
    if (assetName.length > 32) {
      return res.status(400).json({ error: "ASSET_NAME_TOO_LONG" });
    }

    // Validate duration multiplier (1x, 2x, 3x)
    const multiplier = Math.max(1, Math.min(3, Number(durationMultiplier) || 1));
    const creditCost = multiplier;

    // Validate shoutout
    const shoutout = creatorShoutout && typeof creatorShoutout === "string" 
      ? creatorShoutout.slice(0, 50) 
      : undefined;

    // Check credits
    const balance = await credits.getBalance(playerRef);
    if (balance < creditCost) {
      return res.status(402).json({ 
        error: "INSUFFICIENT_CREDITS", 
        required: creditCost, 
        balance 
      });
    }

    // Generate random archetype
    const archetypes = ["STANDARD", "THIN_FLOAT", "DEEP_POOL", "WHIPSAW"] as const;
    const randomArchetype = archetypes[randomInt(0, archetypes.length)];

    // Generate random supply (similar to auto sessions)
    const supplies = [1_000_000, 10_000_000, 100_000_000, 1_000_000_000];
    const randomSupply = supplies[randomInt(0, supplies.length)];

    // Create the session
    const session = createSession({
      assetName: assetName.trim(),
      supply: randomSupply,
      initialPrice: randomInt(1, 101),
      marketIndex: randomInt(1, 101),
      archetype: randomArchetype,
      durationMs: 20 * 60_000 * multiplier,
      closingMs: 2 * 60_000 * multiplier
    });

    // Add creator metadata
    const userSession: SessionRuntime = {
      ...session,
      source: "user" as SessionSource,
      creatorRef: playerRef,
      creatorShoutout: shoutout,
      durationMultiplier: multiplier
    };

    // Deduct credits
    const idem = req.header("Idempotency-Key") ?? `create_${Date.now()}`;
    let deducted = false;
    for (let i = 0; i < creditCost; i++) {
      const result = await credits.consumeOneSession(playerRef, userSession.id, `${idem}_${i}`);
      if (!result.ok && result.reason !== "DUPLICATE") {
        // Rollback if we run out mid-way (unlikely due to earlier check)
        const currentBalance = await credits.getBalance(playerRef);
        return res.status(402).json({ 
          error: "INSUFFICIENT_CREDITS", 
          required: creditCost, 
          balance: currentBalance
        });
      }
      deducted = true;
    }

    if (deducted) {
      receipts?.record({
        playerRef,
        deltaSessions: -creditCost,
        deltaPoints: 0,
        reason: "session_create",
        source: "game",
        externalRef: userSession.id,
        meta: { idempotencyKey: idem, assetName, durationMultiplier: multiplier }
      }).catch(() => {});

      analytics?.record({
        playerRef,
        event: "session_created",
        sessionId: userSession.id,
        meta: { assetName, durationMultiplier: multiplier, archetype: randomArchetype }
      }).catch(() => {});
    }

    // Notify about new session (for session management in index.ts)
    onSessionCreated?.(userSession);

    return res.json({
      ok: true,
      session: {
        id: userSession.id,
        assetName: userSession.assetName,
        phase: userSession.phase,
        price: userSession.price,
        tickIndex: userSession.tickIndex,
        activePlayers: 0,
        endTimeMs: userSession.endTimeMs,
        closingTimeMs: userSession.closingTimeMs,
        source: userSession.source,
        creatorRef: userSession.creatorRef,
        creatorShoutout: userSession.creatorShoutout,
        durationMultiplier: userSession.durationMultiplier
      }
    });
  });
}
