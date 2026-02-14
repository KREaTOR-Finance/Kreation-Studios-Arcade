import type { Archetype, SessionPhase } from "../types/events.js";
import type { Position } from "./mechanics.js";

export type SessionSource = "auto" | "user";

export type SessionRuntime = {
  id: string;
  assetName: string;
  supply: number;
  marketIndex: number;
  archetype: Archetype;

  phase: SessionPhase;
  startTimeMs: number;
  closingTimeMs: number;
  endTimeMs: number;

  tickIndex: number;
  price: number;
  tickHistory: Array<{ tickIndex: number; price: number }>;

  activePlayers: number;
  positions: Position[];

  // Creator attribution for user-created sessions
  source?: SessionSource;
  creatorRef?: string;
  creatorShoutout?: string;
  durationMultiplier?: number; // 1x, 2x, 3x
};
