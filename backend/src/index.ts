import "dotenv/config";
import http from "node:http";
import express from "express";
import cors from "cors";
import { randomInt, randomUUID } from "node:crypto";

import { WsHub } from "./server/ws.js";
import { DevVrfProvider } from "./vrf/devProvider.js";
import { SwitchboardSrsProvider } from "./vrf/switchboardSrsProvider.js";
import { VrfQueue } from "./vrf/queue.js";
import { createSession, stepTick } from "./engine/sessionEngine.js";
import type { SessionRuntime } from "./engine/models.js";
import type { ClientEvent } from "./types/events.js";
import { CONST, realizedPoints, unrealizedPoints } from "./engine/mechanics.js";

import { createDeveloperLeadsStore, buildLeadFromRequest, validateLead } from "./developers/leadsStore.js";
import { requireAdminToken } from "./middleware/adminToken.js";
import { InMemoryCreditsStore } from "./credits/store.js";
import { SqliteCreditsStore } from "./credits/sqliteCreditsStore.js";
import { PostgresCreditsStore } from "./credits/postgresCreditsStore.js";
import { InMemoryRoundsStore } from "./rounds/store.js";
import { SqliteRoundsStore } from "./rounds/sqliteRoundsStore.js";
import { PostgresRoundsStore } from "./rounds/postgresRoundsStore.js";
import { InMemoryPrizesStore } from "./prizes/store.js";
import { SqlitePrizesStore } from "./prizes/sqlitePrizesStore.js";
import { PostgresPrizesStore } from "./prizes/postgresPrizesStore.js";
import { InMemoryReceiptsStore } from "./ledger/receiptsStore.js";
import { SqliteReceiptsStore } from "./ledger/sqliteReceiptsStore.js";
import { PostgresReceiptsStore } from "./ledger/postgresReceiptsStore.js";
import { InMemoryAnalyticsStore } from "./analytics/store.js";
import { SqliteAnalyticsStore } from "./analytics/sqliteAnalyticsStore.js";
import { PostgresAnalyticsStore } from "./analytics/postgresAnalyticsStore.js";
import { RateLimiter } from "./security/rateLimiter.js";
import { registerCreditsRoutes } from "./routes/credits.js";
import { registerPaymentsRoutes } from "./routes/payments.js";
import { registerWebhookRoutes } from "./routes/webhooks.js";
import { registerRoundsRoutes } from "./routes/rounds.js";
import { registerPrizesRoutes } from "./routes/prizes.js";
import { registerSessionRoutes } from "./routes/sessions.js";
import { InMemoryEntitlementsStore } from "./sessions/entitlementsStore.js";

// Seeker Tiles
import { SqliteSeekerTilesStore } from "./seekerTiles/sqliteSeekerTilesStore.js";
import { SeekerMatchmaker } from "./seekerTiles/matchmaker.js";
import { createRuntime, startNextTurn, resolveTurn, allAliveHaveMoved, isTurnExpired, submitMove as seekerSubmitMove, type MatchRuntime as SeekerMatchRuntime } from "./seekerTiles/matchRuntime.js";
import { registerSeekerTilesRoutes } from "./routes/seekerTiles.js";

// BuidL Lucky 8
import { SqliteLucky8Store } from "./lucky8/sqliteLucky8Store.js";
import { DrawScheduler } from "./lucky8/scheduler.js";
import { registerLucky8Routes } from "./routes/lucky8.js";


const PORT = Number(process.env.PORT ?? 8080);
const ORIGIN = process.env.CORS_ORIGIN ?? "*";

const app = express();

// Credits store (authoritative).
// MVP default: SQLite when DATABASE_PATH is set, otherwise in-memory.
const databaseUrl = process.env.DATABASE_URL;
const dbPath = process.env.DATABASE_PATH;
const credits = databaseUrl
  ? new PostgresCreditsStore(databaseUrl)
  : (dbPath ? new SqliteCreditsStore(dbPath) : new InMemoryCreditsStore());
if (!databaseUrl && dbPath && (credits as any).migrate) (credits as any).migrate();

const rounds = databaseUrl
  ? new PostgresRoundsStore(databaseUrl)
  : (dbPath ? new SqliteRoundsStore(dbPath) : new InMemoryRoundsStore());
if (!databaseUrl && dbPath && (rounds as any).migrate) (rounds as any).migrate();

const prizes = databaseUrl
  ? new PostgresPrizesStore(databaseUrl)
  : (dbPath ? new SqlitePrizesStore(dbPath) : new InMemoryPrizesStore());
if (!databaseUrl && dbPath && (prizes as any).migrate) (prizes as any).migrate();

const receipts = databaseUrl
  ? new PostgresReceiptsStore(databaseUrl)
  : (dbPath ? new SqliteReceiptsStore(dbPath) : new InMemoryReceiptsStore());
if (!databaseUrl && dbPath && (receipts as any).migrate) (receipts as any).migrate();

const analytics = databaseUrl
  ? new PostgresAnalyticsStore(databaseUrl)
  : (dbPath ? new SqliteAnalyticsStore(dbPath) : new InMemoryAnalyticsStore());
if (!databaseUrl && dbPath && (analytics as any).migrate) (analytics as any).migrate();

const limiter = new RateLimiter();
const entitlements = new InMemoryEntitlementsStore();

// Seeker Tiles store (SQLite when dbPath set)
const seekerStore = dbPath ? new SqliteSeekerTilesStore(dbPath) : null;
if (seekerStore) seekerStore.migrate();

// Lucky 8 store (SQLite when dbPath set)
const lucky8Store = dbPath ? new SqliteLucky8Store(dbPath) : null;
if (lucky8Store) lucky8Store.migrate();

// Developer leads store (website developer slot submissions).
const developerLeads = createDeveloperLeadsStore();
if ((developerLeads as any).migrate) (developerLeads as any).migrate();

app.use(cors({
  origin: ORIGIN === "*" ? true : ORIGIN,
  allowedHeaders: [
    "content-type",
    "x-printr-player",
    "x-printr-wallet",
    "idempotency-key"
  ]
}));
registerWebhookRoutes(app, { credits, rounds, prizes, receipts, analytics });
app.use(express.json({ limit: "1mb" }));

const server = http.createServer(app);

// VRF (DEV provider for local run). Replace with Switchboard provider for production.
// VRF provider selection:
// - DevVrfProvider for local testing
// - SwitchboardSrsProvider for Trust-first MVP / production
const vrfProvider = process.env.USE_SWITCHBOARD_VRF === "true"
  ? new SwitchboardSrsProvider({
      rpcUrl: process.env.SOLANA_RPC_URL ?? "https://api.mainnet-beta.solana.com",
      commitment: process.env.SOLANA_COMMITMENT ?? "confirmed",
      payerSecretKeyBase58: process.env.SOLANA_PAYER_SECRETKEY_BASE58,
      payerKeypairPath: process.env.SOLANA_PAYER_KEYPAIR_PATH,
      queuePubkey: process.env.SWITCHBOARD_QUEUE_PUBKEY,
      explorerCluster: process.env.SOLANA_EXPLORER_CLUSTER
    })
  : new DevVrfProvider(1337);
const vrfQueue = new VrfQueue(vrfProvider);

// In-memory sessions + player state (MVP)
const sessions = new Map<string, SessionRuntime>();
type PlayerState = { markersRemaining: number; scoreRealized: number; openPositionId?: string };
const playerState = new Map<string, Map<string, PlayerState>>(); // sessionId -> playerId -> state

function getPlayerState(sessionId: string, playerId: string): PlayerState {
  const smap = playerState.get(sessionId) ?? new Map<string, PlayerState>();
  playerState.set(sessionId, smap);
  const ps = smap.get(playerId) ?? { markersRemaining: 10, scoreRealized: 1000 };
  smap.set(playerId, ps);
  return ps;
}

function buildHud(session: SessionRuntime, playerId: string, ps: PlayerState) {
  const open = session.positions.find(p => p.isOpen && p.playerId === playerId) ?? null;
  const unreal = open ? unrealizedPoints(open, session.price) : 0;
  const scoreDisplay = ps.scoreRealized + unreal;
  return {
    type: "PLAYER_HUD",
    sessionId: session.id,
    playerId,
    scoreRealized: ps.scoreRealized,
    scoreDisplay,
    markersRemaining: ps.markersRemaining,
    hasOpen: !!open,
    openPosition: open ? {
      positionId: open.id,
      direction: open.direction,
      leverage: open.leverage,
      commitPoints: open.committedPoints,
      entryPrice: open.entryPrice,
      entryTickIndex: open.entryTickIndex,
      unrealized: unreal
    } : null,
    flags: {
      finalCloseRequired: !!open && ps.markersRemaining <= 1,
      closingPhase: session.phase === "CLOSING"
    }
  };
}

function sendHud(session: SessionRuntime, playerId: string) {
  const ps = getPlayerState(session.id, playerId);
  hub.sendToPlayer(playerId, buildHud(session, playerId, ps));
}

function broadcastHud(session: SessionRuntime) {
  for (const client of hub.getClients()) {
    if (!client.sessionSubs.has(session.id)) continue;
    const ps = getPlayerState(session.id, client.playerId);
    hub.sendToPlayer(client.playerId, buildHud(session, client.playerId, ps));
  }
}

function onClientEvent(playerId: string, ev: ClientEvent) {
  if (ev.type === "SESSION_SUBSCRIBE") {
    const s = sessions.get(ev.sessionId);
    if (!s) return;
    hub.subscribe(playerId, s.id);
    const now = Date.now();
    hub.sendToPlayer(playerId, {
      type: "SESSION_STATE",
      sessionId: s.id,
      phase: s.phase,
      tickIndex: s.tickIndex,
      price: s.price,
      timeRemainingMs: Math.max(0, s.endTimeMs - now),
      closingRemainingMs: Math.max(0, s.closingTimeMs - now),
      marketIndex: s.marketIndex,
      supply: s.supply,
      archetype: s.archetype,
      assetName: s.assetName,
      history: s.tickHistory
    });
    sendHud(s, playerId);
    return;
  }

  const s = sessions.get(ev.sessionId);
  if (!s) return;

  // Auto-subscribe on first intent
  hub.subscribe(playerId, s.id);

  const ps = getPlayerState(s.id, playerId);
  const closing = s.phase !== "LIVE";
  let didUpdate = false;

  if (ev.intent === "OPEN") {
    if (closing) return;
    // Require at least one marker remaining for the eventual close.
    if (ps.markersRemaining <= 1) return;
    // enforce max 1 open per player per session
    const alreadyOpen = s.positions.some(p => p.isOpen && p.playerId === playerId);
    if (alreadyOpen) return;

    const commit = Math.max(1, Math.min(1000, ev.payload.commitPoints ?? 250));
    const leverage = Math.max(1, Math.min(CONST.LEV_MAX, ev.payload.leverage ?? 1));
    const direction = ev.payload.direction ?? "LONG";

    const posId = randomUUID();
    s.positions.push({
      id: posId,
      playerId,
      sessionId: s.id,
      entryTickIndex: s.tickIndex,
      entryPrice: s.price,
      committedPoints: commit,
      leverage,
      direction,
      isOpen: true
    });
    ps.markersRemaining -= 1;
    ps.openPositionId = posId;

    hub.sendToPlayer(playerId, { type: "FX_EVENT", sessionId: s.id, playerId, fx: "COMMIT_SONAR", atTickIndex: s.tickIndex });
    didUpdate = true;
  }

  if (ev.intent === "CLOSE") {
    const pos = s.positions.find(p => p.isOpen && p.playerId === playerId);
    if (!pos) return;
    if ((s.tickIndex - pos.entryTickIndex) < CONST.MIN_HOLD_TICKS) return;
    const canSpendMarker = ps.markersRemaining > 0;

    pos.isOpen = false;
    const delta = realizedPoints(pos, s.price);
    ps.scoreRealized += delta;
    if (canSpendMarker) ps.markersRemaining -= 1;
    ps.openPositionId = undefined;

    hub.sendToPlayer(playerId, { type: "FX_EVENT", sessionId: s.id, playerId, fx: delta >= 0 ? "CLOSE_GAIN" : "CLOSE_LOSS", atTickIndex: s.tickIndex, meta: { pointsDelta: delta } });
    didUpdate = true;
  }

  if (didUpdate) sendHud(s, playerId);
}

const hub = new WsHub(server, onClientEvent);

// Session queue for excess user-created sessions
const sessionQueue: SessionRuntime[] = [];
const MAX_CONCURRENT_SESSIONS = 4;

function createAutoSession(index: number): SessionRuntime {
  const archetypes = ["STANDARD", "THIN_FLOAT", "DEEP_POOL", "WHIPSAW"] as const;
  const supplies = [1_000_000, 10_000_000, 100_000_000, 1_000_000_000];
  return createSession({
    assetName: `AutoAsset-${index + 1}`,
    supply: supplies[index % supplies.length],
    initialPrice: randomInt(1, 101),
    marketIndex: randomInt(1, 101),
    archetype: archetypes[index % archetypes.length]
  });
}

function resetSessions() {
  sessions.clear();
  playerState.clear();
  sessionQueue.length = 0;

  for (let i = 0; i < MAX_CONCURRENT_SESSIONS; i++) {
    const s = createAutoSession(i);
    sessions.set(s.id, s);
  }
}
resetSessions();

// Add a new session, managing the 4-session limit
function addOrQueueSession(newSession: SessionRuntime): void {
  const activeSessions = Array.from(sessions.values());
  const liveSessions = activeSessions.filter(s => s.phase !== "ENDED");
  
  if (liveSessions.length < MAX_CONCURRENT_SESSIONS) {
    // We have room, just add it
    sessions.set(newSession.id, newSession);
    console.info("session_added", { 
      sessionId: newSession.id, 
      assetName: newSession.assetName,
      creator: newSession.creatorRef,
      totalSessions: sessions.size 
    });
    return;
  }
  
  // At limit - try to replace an auto session
  const autoSessions = liveSessions.filter(s => !s.creatorRef);
  if (autoSessions.length > 0) {
    // Replace the oldest auto session
    const toReplace = autoSessions[0];
    sessions.delete(toReplace.id);
    playerState.delete(toReplace.id);
    sessions.set(newSession.id, newSession);
    console.info("session_replaced_auto", { 
      newSessionId: newSession.id, 
      oldSessionId: toReplace.id,
      assetName: newSession.assetName,
      creator: newSession.creatorRef 
    });
    return;
  }
  
  // All sessions are user-created, add to queue
  sessionQueue.push(newSession);
  console.info("session_queued", { 
    sessionId: newSession.id, 
    assetName: newSession.assetName,
    creator: newSession.creatorRef,
    queuePosition: sessionQueue.length 
  });
}

// Process queue when a session ends
function processQueue(): void {
  if (sessionQueue.length === 0) return;
  
  const activeSessions = Array.from(sessions.values());
  const liveSessions = activeSessions.filter(s => s.phase !== "ENDED");
  const slotsAvailable = MAX_CONCURRENT_SESSIONS - liveSessions.length;
  
  for (let i = 0; i < slotsAvailable && sessionQueue.length > 0; i++) {
    const nextSession = sessionQueue.shift()!;
    sessions.set(nextSession.id, nextSession);
    console.info("session_activated_from_queue", { 
      sessionId: nextSession.id, 
      assetName: nextSession.assetName,
      creator: nextSession.creatorRef 
    });
  }
}


app.get("/health", (_, res) => res.json({ ok: true }));

// ---- Developer Leads (Kreation Studios Games) ----
// Public endpoint (no auth required). Used by /developers submit form.
app.post("/api/developer-leads", async (req, res) => {
  try {
    // Optional playerRef if provided (Telegram/web identity) — not required.
    const playerRef = (req.header("X-Player-Ref") ?? "").toString() || undefined;

    const input = buildLeadFromRequest(req, req.body, playerRef);
    const err = validateLead(input);
    if (err) return res.status(400).json({ ok: false, error: err });

    // Honeypot field support (if frontend sends it); reject if filled.
    const honey = String((req.body as any).company ?? "").trim();
    if (honey) return res.status(400).json({ ok: false, error: "BOT_DETECTED" });

    const created = await developerLeads.createLead(input);
    return res.json({ ok: true, leadId: created.id });
  } catch (e: any) {
    return res.status(500).json({ ok: false, error: e?.message ?? "LEAD_CREATE_FAILED" });
  }
});

// Admin: list developer leads (for ops / review without logging into Supabase).
// Requires header: X-Admin-Token: <ADMIN_TOKEN>
app.get("/api/admin/developer-leads", requireAdminToken, async (req, res) => {
  try {
    const limit = Math.max(1, Math.min(200, Number(req.query.limit ?? 50)));
    const offset = Math.max(0, Number(req.query.offset ?? 0));
    const result = await developerLeads.listLeads({ limit, offset });
    return res.json({ ok: true, ...result, limit, offset });
  } catch (e: any) {
    return res.status(500).json({ ok: false, error: e?.message ?? "LIST_FAILED" });
  }
});


registerCreditsRoutes(app, {
  credits,
  sessions,
  entitlements,
  receipts,
  analytics,
  limiter,
  playTokenTtlMs: Number(process.env.PLAY_TOKEN_TTL_MS ?? 60 * 60 * 1000)
});
registerPaymentsRoutes(app, analytics);
registerRoundsRoutes(app, { rounds, vrf: vrfProvider, limiter, analytics, receipts });
registerPrizesRoutes(app, { prizes, receipts, analytics, limiter });
registerSessionRoutes(app, { 
  sessions, 
  entitlements, 
  credits, 
  receipts, 
  analytics, 
  limiter,
  onSessionCreated: addOrQueueSession
});

// ---- Seeker Tiles ----
const seekerActiveMatches = new Map<string, SeekerMatchRuntime>();

const seekerMatchmaker = new SeekerMatchmaker((match, playerRefs) => {
  const rt = createRuntime(match);
  seekerActiveMatches.set(match.id, rt);

  // Persist match
  seekerStore?.createMatch(match);

  // Notify all players
  for (const ref of playerRefs) {
    hub.subscribeToRoom(ref, `seeker:${match.id}`);
    hub.sendToPlayer(ref, {
      type: "ST_MATCH_FOUND",
      matchId: match.id,
      players: match.players.map(p => ({ playerRef: p.playerRef, color: p.color, points: p.points })),
    });
  }

  // Start first turn
  startNextTurn(rt);
  hub.broadcastToRoom(`seeker:${match.id}`, {
    type: "ST_TURN_START",
    matchId: match.id,
    turnNumber: rt.match.turnNumber,
    deadlineMs: rt.turnDeadlineMs,
    alivePlayers: rt.match.players.filter(p => p.status === "ALIVE").map(p => p.playerRef),
  });
});

if (seekerStore) {
  registerSeekerTilesRoutes(app, {
    store: seekerStore,
    credits,
    matchmaker: seekerMatchmaker,
    activeMatches: seekerActiveMatches,
    hub,
    limiter,
  });
}

// Seeker Tiles turn tick (check deadlines every 1s) — multiplayer only
setInterval(() => {
  for (const [matchId, rt] of seekerActiveMatches) {
    if (rt.match.status !== "ACTIVE") continue;
    // Skip single-player matches (they resolve inline in the route handler)
    if (rt.match.players.length === 1) continue;
    if (!isTurnExpired(rt) && !allAliveHaveMoved(rt)) continue;

    // Resolve turn
    const result = resolveTurn(rt);

    // Persist moves
    for (const move of result.moves) {
      seekerStore?.recordMove({
        matchId,
        playerRef: move.playerRef,
        turnNumber: result.turnNumber,
        tileIndex: move.tileIndex,
        tileType: move.tileType,
        pointsChange: move.pointsChange,
        stealTarget: move.stealTarget,
      });
    }

    // Broadcast turn result
    hub.broadcastToRoom(`seeker:${matchId}`, {
      type: "ST_TURN_RESULT",
      matchId,
      turnNumber: result.turnNumber,
      moves: result.moves,
      eliminations: result.eliminations,
    });

    // Broadcast individual eliminations
    for (const elim of result.eliminations) {
      hub.broadcastToRoom(`seeker:${matchId}`, {
        type: "ST_PLAYER_ELIMINATED",
        matchId,
        playerId: elim,
      });
    }

    // Broadcast steals
    for (const move of result.moves) {
      if (move.stealTarget) {
        hub.broadcastToRoom(`seeker:${matchId}`, {
          type: "ST_STEAL",
          matchId,
          stealerId: move.playerRef,
          targetId: move.stealTarget,
          amount: move.stealAmount,
        });
      }
    }

    if (result.gameEnded) {
      hub.broadcastToRoom(`seeker:${matchId}`, {
        type: "ST_MATCH_END",
        matchId,
        winner: result.winnerId,
        scores: rt.match.players.map(p => ({ playerRef: p.playerRef, points: p.points, status: p.status })),
        reason: result.endReason,
      });
      seekerStore?.updateMatch(rt.match);
      seekerActiveMatches.delete(matchId);
    } else {
      // Start next turn
      startNextTurn(rt);
      hub.broadcastToRoom(`seeker:${matchId}`, {
        type: "ST_TURN_START",
        matchId,
        turnNumber: rt.match.turnNumber,
        deadlineMs: rt.turnDeadlineMs,
        alivePlayers: rt.match.players.filter(p => p.status === "ALIVE").map(p => p.playerRef),
      });
    }
  }
}, 1_000);

// ---- BuidL Lucky 8 ----
let lucky8Scheduler: DrawScheduler | null = null;
if (lucky8Store) {
  lucky8Scheduler = new DrawScheduler(lucky8Store, credits, hub);
  lucky8Scheduler.start();
  registerLucky8Routes(app, {
    store: lucky8Store,
    credits,
    scheduler: lucky8Scheduler,
    hub,
    limiter,
  });
}

// Handle WS messages for new games
hub.setRawMessageHandler((playerId, msg) => {
  if (msg.type === "ST_SUBSCRIBE" && msg.matchId) {
    hub.subscribeToRoom(playerId, `seeker:${msg.matchId}`);
    const rt = seekerActiveMatches.get(msg.matchId);
    if (rt) {
      hub.sendToPlayer(playerId, {
        type: "ST_TURN_START",
        matchId: rt.match.id,
        turnNumber: rt.match.turnNumber,
        deadlineMs: rt.turnDeadlineMs,
        alivePlayers: rt.match.players.filter(p => p.status === "ALIVE").map(p => p.playerRef),
      });
    }
  }
  if (msg.type === "ST_MOVE" && msg.matchId && typeof msg.tileIndex === "number") {
    const rt = seekerActiveMatches.get(msg.matchId);
    if (rt) seekerSubmitMove(rt, playerId, msg.tileIndex);
  }
  if (msg.type === "L8_SUBSCRIBE") {
    hub.subscribeToRoom(playerId, "lucky8");
  }
});

app.get("/sessions", (_, res) => {
  res.json(Array.from(sessions.values()).map(s => ({
    id: s.id,
    assetName: s.assetName,
    supply: s.supply,
    marketIndex: s.marketIndex,
    archetype: s.archetype,
    phase: s.phase,
    price: s.price,
    tickIndex: s.tickIndex,
    activePlayers: s.activePlayers,
    endTimeMs: s.endTimeMs,
    closingTimeMs: s.closingTimeMs,
    source: s.source ?? "auto",
    creatorRef: s.creatorRef,
    creatorShoutout: s.creatorShoutout,
    durationMultiplier: s.durationMultiplier ?? 1
  })));
});

setInterval(async () => {
  let sessionsEnded = false;
  
  for (const [id, s] of sessions.entries()) {
    const clients = Array.from(hub.getClients());
    s.activePlayers = clients.filter(c => c.sessionSubs.has(id)).length;

    const prev = s;
    let next = await stepTick(s, { vrfQueue, onBroadcast: (ev) => hub.broadcastToSession(id, ev) });

    const breakpoints = next.positions.filter(pos => {
      const prevPos = prev.positions.find(p => p.id === pos.id);
      return !!prevPos && prevPos.isOpen && !pos.isOpen && pos.wasBreakPoint;
    });
    for (const pos of breakpoints) {
      const ps = getPlayerState(next.id, pos.playerId);
      const delta = realizedPoints(pos, next.price);
      ps.scoreRealized += delta;
      ps.openPositionId = undefined;
      hub.sendToPlayer(pos.playerId, {
        type: "FX_EVENT",
        sessionId: next.id,
        playerId: pos.playerId,
        fx: "BREAK_POINT",
        atTickIndex: next.tickIndex,
        meta: { pointsDelta: delta }
      });
    }

    if (prev.phase !== "ENDED" && next.phase === "ENDED") {
      sessionsEnded = true;
      const forfeits = next.positions.filter(p => p.isOpen);
      if (forfeits.length) {
        next = {
          ...next,
          positions: next.positions.map(p => p.isOpen ? { ...p, isOpen: false } : p)
        };
        for (const pos of forfeits) {
          const ps = getPlayerState(next.id, pos.playerId);
          const rawDelta = realizedPoints(pos, next.price);
          const delta = rawDelta < 0 ? rawDelta : 0;
          if (delta !== 0) ps.scoreRealized += delta;
          ps.openPositionId = undefined;
          hub.sendToPlayer(pos.playerId, {
            type: "FX_EVENT",
            sessionId: next.id,
            playerId: pos.playerId,
            fx: "FORFEIT",
            atTickIndex: next.tickIndex,
            meta: { pointsDelta: delta }
          });
        }
      }
    }

    sessions.set(id, next);
    broadcastHud(next);
  }

  // Process queue if sessions ended
  if (sessionsEnded) {
    processQueue();
  }
  
  // Maintain 4 concurrent sessions - fill with auto sessions if needed
  const liveSessions = Array.from(sessions.values()).filter(s => s.phase !== "ENDED");
  const slotsToFill = MAX_CONCURRENT_SESSIONS - liveSessions.length;
  
  if (slotsToFill > 0 && sessionQueue.length === 0) {
    // Fill with auto sessions
    const existingCount = liveSessions.filter(s => !s.creatorRef).length;
    for (let i = 0; i < slotsToFill; i++) {
      const autoSession = createAutoSession(existingCount + i);
      sessions.set(autoSession.id, autoSession);
      console.info("auto_session_created", { 
        sessionId: autoSession.id, 
        assetName: autoSession.assetName 
      });
    }
  }

  // Only reset if truly everything is gone
  if (sessions.size === 0) {
    resetSessions();
  }
}, 5_000);

server.listen(PORT, () => console.log(`PrintR backend listening on :${PORT}`));
