import { randomInt, randomUUID } from "node:crypto";

export type TileType = "SAFE" | "ELIMINATION" | "BONUS" | "STEAL";

export type TileConfig = {
  type: TileType;
  value: number;       // points for SAFE/BONUS, steal amount for STEAL, 0 for ELIMINATION
  revealed: boolean;
  revealedBy: string | null;
};

export type MoveResult = {
  tileType: TileType;
  pointsChange: number;
  eliminated: boolean;
  stealTarget: string | null;
  stealAmount: number;
};

export type SeekerPlayer = {
  playerRef: string;
  points: number;
  status: "ALIVE" | "ELIMINATED" | "SPECTATOR";
  color: number; // 0-3
  consecutiveSafe: number;
  lastStolenTurn: number; // turn number when last stolen from (-1 = never)
};

export type MatchState = {
  id: string;
  grid: TileConfig[];
  players: SeekerPlayer[];
  turnNumber: number;
  maxTurns: number;
  antePoints: number;
  status: "WAITING" | "ACTIVE" | "ENDED";
  createdAtMs: number;
  startedAtMs: number | null;
  endedAtMs: number | null;
  winnerId: string | null;
};

/** Generate a shuffled 10x10 grid of 100 tiles. */
export function generateGrid(): TileConfig[] {
  const tiles: TileConfig[] = [];

  // 60 safe tiles (1-5 pts each)
  for (let i = 0; i < 60; i++) {
    tiles.push({ type: "SAFE", value: randomInt(1, 6), revealed: false, revealedBy: null });
  }
  // 15 elimination tiles
  for (let i = 0; i < 15; i++) {
    tiles.push({ type: "ELIMINATION", value: 0, revealed: false, revealedBy: null });
  }
  // 15 bonus tiles (10-25 pts)
  for (let i = 0; i < 15; i++) {
    tiles.push({ type: "BONUS", value: randomInt(10, 26), revealed: false, revealedBy: null });
  }
  // 10 steal tiles (5-15 pts)
  for (let i = 0; i < 10; i++) {
    tiles.push({ type: "STEAL", value: randomInt(5, 16), revealed: false, revealedBy: null });
  }

  // Fisher-Yates shuffle
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = randomInt(0, i + 1);
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }

  return tiles;
}

/**
 * Resolve a tile reveal for a player.
 * Returns the result but does NOT mutate state - caller applies changes.
 */
export function resolveTile(
  grid: TileConfig[],
  tileIndex: number,
  playerRef: string,
  players: SeekerPlayer[],
  turnNumber: number
): MoveResult {
  const tile = grid[tileIndex];

  switch (tile.type) {
    case "SAFE": {
      // Consecutive safe tile bonus multiplier
      const player = players.find(p => p.playerRef === playerRef)!;
      const mult = Math.min(3, 1 + player.consecutiveSafe * 0.5);
      const pts = Math.round(tile.value * mult);
      return { tileType: "SAFE", pointsChange: pts, eliminated: false, stealTarget: null, stealAmount: 0 };
    }

    case "ELIMINATION":
      return { tileType: "ELIMINATION", pointsChange: 0, eliminated: true, stealTarget: null, stealAmount: 0 };

    case "BONUS":
      return { tileType: "BONUS", pointsChange: tile.value, eliminated: false, stealTarget: null, stealAmount: 0 };

    case "STEAL": {
      // Pick a random alive player that isn't the stealer and wasn't stolen from last turn
      const candidates = players.filter(
        p => p.playerRef !== playerRef && p.status === "ALIVE" && p.lastStolenTurn !== turnNumber - 1
      );
      if (candidates.length === 0) {
        // No valid steal target - treat as safe with small bonus
        return { tileType: "STEAL", pointsChange: tile.value, eliminated: false, stealTarget: null, stealAmount: 0 };
      }
      const target = candidates[randomInt(0, candidates.length)];
      const stealAmt = Math.min(tile.value, target.points);
      return { tileType: "STEAL", pointsChange: stealAmt, eliminated: false, stealTarget: target.playerRef, stealAmount: stealAmt };
    }
  }
}

/** Check if the game should end. */
export function checkGameEnd(match: MatchState): { ended: boolean; winnerId: string | null; reason: string } {
  const alive = match.players.filter(p => p.status === "ALIVE");

  if (alive.length === 0) {
    return { ended: true, winnerId: null, reason: "ELIMINATED" };
  }
  if (alive.length === 1 && match.players.length > 1) {
    return { ended: true, winnerId: alive[0].playerRef, reason: "LAST_STANDING" };
  }
  if (match.turnNumber >= match.maxTurns) {
    const sorted = [...alive].sort((a, b) => b.points - a.points);
    return { ended: true, winnerId: sorted[0].playerRef, reason: "MAX_TURNS" };
  }
  const unrevealed = match.grid.filter(t => !t.revealed && t.type !== "ELIMINATION").length;
  if (unrevealed === 0) {
    const sorted = [...alive].sort((a, b) => b.points - a.points);
    return { ended: true, winnerId: sorted[0].playerRef, reason: "ALL_REVEALED" };
  }

  return { ended: false, winnerId: null, reason: "" };
}

export function createMatchState(playerRefs: string[], antePoints = 10): MatchState {
  return {
    id: randomUUID(),
    grid: generateGrid(),
    players: playerRefs.map((ref, i) => ({
      playerRef: ref,
      points: 100,
      status: "ALIVE",
      color: i,
      consecutiveSafe: 0,
      lastStolenTurn: -1,
    })),
    turnNumber: 0,
    maxTurns: 20,
    antePoints,
    status: "ACTIVE",
    createdAtMs: Date.now(),
    startedAtMs: Date.now(),
    endedAtMs: null,
    winnerId: null,
  };
}
