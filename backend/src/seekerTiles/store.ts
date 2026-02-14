import type { MatchState, SeekerPlayer, MoveResult } from "./engine.js";

export type SeekerMoveRecord = {
  id: string;
  matchId: string;
  playerRef: string;
  turnNumber: number;
  tileIndex: number;
  tileType: string;
  pointsChange: number;
  stealTarget: string | null;
  createdAtMs: number;
};

export type MatchSummary = {
  id: string;
  status: string;
  turnNumber: number;
  playerCount: number;
  winnerId: string | null;
  createdAtMs: number;
  endedAtMs: number | null;
};

export interface SeekerTilesStore {
  createMatch(match: MatchState): Promise<void>;
  getMatch(id: string): Promise<MatchState | null>;
  updateMatch(match: MatchState): Promise<void>;
  recordMove(move: Omit<SeekerMoveRecord, "id" | "createdAtMs">): Promise<SeekerMoveRecord>;
  getMatchHistory(playerRef: string, limit?: number): Promise<MatchSummary[]>;
  getLeaderboard(limit?: number): Promise<Array<{ playerRef: string; wins: number; gamesPlayed: number }>>;
  getHighScore(playerRef: string): Promise<number>;
}
