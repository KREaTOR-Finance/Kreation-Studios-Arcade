import { resolveTile, checkGameEnd, type MatchState, type TileType } from "./engine.js";

export type PendingMove = {
  playerRef: string;
  tileIndex: number;
};

export type TurnResult = {
  turnNumber: number;
  moves: Array<{
    playerRef: string;
    tileIndex: number;
    tileType: TileType;
    pointsChange: number;
    eliminated: boolean;
    stealTarget: string | null;
    stealAmount: number;
  }>;
  eliminations: string[];
  gameEnded: boolean;
  winnerId: string | null;
  endReason: string;
};

export type MatchRuntime = {
  match: MatchState;
  turnDeadlineMs: number;
  pendingMoves: Map<string, number>; // playerRef -> tileIndex
};

const TURN_DURATION_MS = 30_000;

export function createRuntime(match: MatchState): MatchRuntime {
  return {
    match,
    turnDeadlineMs: Date.now() + TURN_DURATION_MS,
    pendingMoves: new Map(),
  };
}

export function startNextTurn(rt: MatchRuntime): void {
  rt.match.turnNumber += 1;
  rt.pendingMoves.clear();
  rt.turnDeadlineMs = Date.now() + TURN_DURATION_MS;
}

export function submitMove(rt: MatchRuntime, playerRef: string, tileIndex: number): { ok: boolean; reason?: string } {
  const player = rt.match.players.find(p => p.playerRef === playerRef);
  if (!player || player.status !== "ALIVE") return { ok: false, reason: "NOT_ALIVE" };
  if (rt.pendingMoves.has(playerRef)) return { ok: false, reason: "ALREADY_MOVED" };
  if (tileIndex < 0 || tileIndex >= 100) return { ok: false, reason: "INVALID_TILE" };
  if (rt.match.grid[tileIndex].revealed) return { ok: false, reason: "ALREADY_REVEALED" };

  rt.pendingMoves.set(playerRef, tileIndex);
  return { ok: true };
}

export function allAliveHaveMoved(rt: MatchRuntime): boolean {
  const alive = rt.match.players.filter(p => p.status === "ALIVE");
  return alive.every(p => rt.pendingMoves.has(p.playerRef));
}

export function isTurnExpired(rt: MatchRuntime): boolean {
  return Date.now() >= rt.turnDeadlineMs;
}

/** Resolve all pending moves simultaneously. Mutates match state. */
export function resolveTurn(rt: MatchRuntime): TurnResult {
  const moves: TurnResult["moves"] = [];
  const eliminations: string[] = [];

  // Alive players who didn't move get a random unrevealed tile
  for (const p of rt.match.players) {
    if (p.status !== "ALIVE") continue;
    if (!rt.pendingMoves.has(p.playerRef)) {
      // Auto-pick a random unrevealed tile
      const unrevealed = rt.match.grid
        .map((t, i) => ({ t, i }))
        .filter(x => !x.t.revealed && !Array.from(rt.pendingMoves.values()).includes(x.i));
      if (unrevealed.length > 0) {
        const pick = unrevealed[Math.floor(Math.random() * unrevealed.length)];
        rt.pendingMoves.set(p.playerRef, pick.i);
      }
    }
  }

  // Resolve each move
  for (const [playerRef, tileIndex] of rt.pendingMoves) {
    const player = rt.match.players.find(p => p.playerRef === playerRef);
    if (!player || player.status !== "ALIVE") continue;

    const result = resolveTile(rt.match.grid, tileIndex, playerRef, rt.match.players, rt.match.turnNumber);

    // Mark tile revealed
    rt.match.grid[tileIndex].revealed = true;
    rt.match.grid[tileIndex].revealedBy = playerRef;

    // Apply result
    if (result.eliminated) {
      player.status = "ELIMINATED";
      player.consecutiveSafe = 0;
      eliminations.push(playerRef);
    } else {
      player.points += result.pointsChange;
      if (result.tileType === "SAFE" || result.tileType === "BONUS") {
        player.consecutiveSafe += 1;
      } else {
        player.consecutiveSafe = 0;
      }

      if (result.stealTarget) {
        const target = rt.match.players.find(p => p.playerRef === result.stealTarget);
        if (target) {
          target.points -= result.stealAmount;
          target.lastStolenTurn = rt.match.turnNumber;
        }
      }
    }

    moves.push({
      playerRef,
      tileIndex,
      tileType: result.tileType,
      pointsChange: result.pointsChange,
      eliminated: result.eliminated,
      stealTarget: result.stealTarget,
      stealAmount: result.stealAmount,
    });
  }

  // Check game end
  const endCheck = checkGameEnd(rt.match);

  const turnResult: TurnResult = {
    turnNumber: rt.match.turnNumber,
    moves,
    eliminations,
    gameEnded: endCheck.ended,
    winnerId: endCheck.winnerId,
    endReason: endCheck.reason,
  };

  if (endCheck.ended) {
    rt.match.status = "ENDED";
    rt.match.endedAtMs = Date.now();
    rt.match.winnerId = endCheck.winnerId;
  }

  rt.pendingMoves.clear();
  return turnResult;
}
