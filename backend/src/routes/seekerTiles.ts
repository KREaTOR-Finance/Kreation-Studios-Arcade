import { Router, type Express } from "express";
import { requirePlayerRef, getPlayerRef } from "../middleware/playerRef.js";
import type { CreditsStore } from "../credits/store.js";
import type { SeekerTilesStore } from "../seekerTiles/store.js";
import type { SeekerMatchmaker } from "../seekerTiles/matchmaker.js";
import type { MatchRuntime } from "../seekerTiles/matchRuntime.js";
import type { WsHub } from "../server/ws.js";
import type { RateLimiter } from "../security/rateLimiter.js";
import { createMatchState } from "../seekerTiles/engine.js";
import { createRuntime, startNextTurn, submitMove, resolveTurn, allAliveHaveMoved } from "../seekerTiles/matchRuntime.js";

type Deps = {
  store: SeekerTilesStore;
  credits: CreditsStore;
  matchmaker: SeekerMatchmaker;
  activeMatches: Map<string, MatchRuntime>;
  hub: WsHub;
  limiter: RateLimiter;
};

export function registerSeekerTilesRoutes(app: Express, deps: Deps) {
  const r = Router();
  r.use(requirePlayerRef);

  // ---- Single-Player ----

  // Start a single-player game
  r.post("/start-game", async (req, res) => {
    const playerRef = getPlayerRef(req);
    if (!deps.limiter.allow(playerRef, 5, 60_000)) {
      return res.status(429).json({ ok: false, error: "RATE_LIMITED" });
    }

    // Consume 1 credit
    const consume = await deps.credits.consumeOneSession(playerRef, `seeker-solo-${Date.now()}`);
    if (!consume.ok) {
      return res.json({ ok: false, error: consume.reason });
    }

    // Create single-player match
    const match = createMatchState([playerRef]);
    const rt = createRuntime(match);
    startNextTurn(rt);

    deps.activeMatches.set(match.id, rt);
    await deps.store.createMatch(match);

    const sanitized = sanitizeMatchForClient(rt);
    return res.json({ ok: true, matchId: match.id, match: sanitized });
  });

  // High score (single-player)
  r.get("/high-score", async (req, res) => {
    const playerRef = getPlayerRef(req);
    const highScore = await deps.store.getHighScore(playerRef);
    return res.json({ ok: true, highScore });
  });

  // ---- Multiplayer ----

  // Join matchmaking queue
  r.post("/join-queue", async (req, res) => {
    const playerRef = getPlayerRef(req);
    if (!deps.limiter.allow(playerRef, 5, 60_000)) {
      return res.status(429).json({ ok: false, error: "RATE_LIMITED" });
    }

    // Consume 1 credit as ante
    const consume = await deps.credits.consumeOneSession(playerRef, `seeker-ante-${Date.now()}`);
    if (!consume.ok) {
      return res.json({ ok: false, error: consume.reason });
    }

    const result = deps.matchmaker.joinQueue(playerRef);
    return res.json({ ok: true, ...result, queueSize: deps.matchmaker.getQueueSize() });
  });

  // Leave queue
  r.post("/leave-queue", async (req, res) => {
    const playerRef = getPlayerRef(req);
    const left = deps.matchmaker.leaveQueue(playerRef);

    if (left) {
      // Refund credit
      try {
        await deps.credits.addLedger({
          playerRef,
          deltaSessions: 1,
          reason: "refund",
          source: "system",
          externalRef: `seeker-refund-${Date.now()}`,
          meta: { game: "seeker-tiles" },
        });
      } catch {}
    }

    return res.json({ ok: true, left });
  });

  // Queue status
  r.get("/queue-status", async (_req, res) => {
    return res.json({
      ok: true,
      queueSize: deps.matchmaker.getQueueSize(),
      activeMatches: deps.activeMatches.size,
    });
  });

  // ---- Shared ----

  // Get match state (sanitized - no hidden tile types)
  r.get("/match/:id", async (req, res) => {
    const rt = deps.activeMatches.get(req.params.id);
    if (rt) {
      const sanitized = sanitizeMatchForClient(rt);
      return res.json({ ok: true, match: sanitized });
    }
    const stored = await deps.store.getMatch(req.params.id);
    if (!stored) return res.status(404).json({ ok: false, error: "NOT_FOUND" });
    return res.json({ ok: true, match: stored });
  });

  // Submit move — single-player resolves inline, multiplayer stores pending
  r.post("/move", async (req, res) => {
    const playerRef = getPlayerRef(req);
    const { matchId, tileIndex } = req.body ?? {};
    if (!matchId || typeof tileIndex !== "number") {
      return res.status(400).json({ ok: false, error: "INVALID_INPUT" });
    }
    if (!deps.limiter.allow(playerRef, 2, 2_000)) {
      return res.status(429).json({ ok: false, error: "RATE_LIMITED" });
    }

    const rt = deps.activeMatches.get(matchId);
    if (!rt) return res.status(404).json({ ok: false, error: "MATCH_NOT_FOUND" });

    const result = submitMove(rt, playerRef, tileIndex);
    if (!result.ok) return res.json({ ok: false, reason: result.reason });

    // Single-player: resolve turn immediately
    if (rt.match.players.length === 1 && allAliveHaveMoved(rt)) {
      const turnResult = resolveTurn(rt);

      // Persist moves
      for (const move of turnResult.moves) {
        await deps.store.recordMove({
          matchId,
          playerRef: move.playerRef,
          turnNumber: turnResult.turnNumber,
          tileIndex: move.tileIndex,
          tileType: move.tileType,
          pointsChange: move.pointsChange,
          stealTarget: move.stealTarget,
        });
      }

      if (turnResult.gameEnded) {
        await deps.store.updateMatch(rt.match);
        deps.activeMatches.delete(matchId);
      } else {
        startNextTurn(rt);
      }

      const sanitized = sanitizeMatchForClient(rt);
      return res.json({
        ok: true,
        turnResult,
        match: sanitized,
        gameEnded: turnResult.gameEnded,
        winnerId: turnResult.winnerId,
        endReason: turnResult.endReason,
      });
    }

    // Multiplayer: move stored, will be resolved by the setInterval tick
    return res.json({ ok: result.ok, reason: result.reason });
  });

  // Player match history
  r.get("/history", async (req, res) => {
    const playerRef = getPlayerRef(req);
    const history = await deps.store.getMatchHistory(playerRef);
    return res.json({ ok: true, history });
  });

  // Leaderboard
  r.get("/leaderboard", async (req, res) => {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit ?? 20)));
    const leaderboard = await deps.store.getLeaderboard(limit);
    return res.json({ ok: true, leaderboard });
  });

  app.use("/api/seeker-tiles", r);
}

function sanitizeMatchForClient(rt: { match: any }) {
  const m = rt.match;
  return {
    id: m.id,
    grid: m.grid.map((t: any) => ({
      revealed: t.revealed,
      revealedBy: t.revealedBy,
      // Only show type/value if revealed
      ...(t.revealed ? { type: t.type, value: t.value } : {}),
    })),
    players: m.players,
    turnNumber: m.turnNumber,
    maxTurns: m.maxTurns,
    status: m.status,
    winnerId: m.winnerId,
    turnDeadlineMs: (rt as any).turnDeadlineMs,
  };
}
