import { createMatchState, type MatchState } from "./engine.js";

export type QueueEntry = {
  playerRef: string;
  joinedAtMs: number;
};

export type MatchFoundCallback = (match: MatchState, playerRefs: string[]) => void;

const MAX_PLAYERS = 4;
const MIN_PLAYERS = 2;
const QUEUE_TIMEOUT_MS = 30_000; // start with 2+ after 30s

export class SeekerMatchmaker {
  private queue: QueueEntry[] = [];
  private onMatchFound: MatchFoundCallback;
  private checkInterval: ReturnType<typeof setInterval> | null = null;

  constructor(onMatchFound: MatchFoundCallback) {
    this.onMatchFound = onMatchFound;
    this.checkInterval = setInterval(() => this.checkTimeout(), 5_000);
  }

  joinQueue(playerRef: string): { status: "QUEUED"; position: number } | { status: "ALREADY_QUEUED" } {
    if (this.queue.some(e => e.playerRef === playerRef)) {
      return { status: "ALREADY_QUEUED" };
    }
    this.queue.push({ playerRef, joinedAtMs: Date.now() });

    if (this.queue.length >= MAX_PLAYERS) {
      this.startMatch();
    }

    return { status: "QUEUED", position: this.queue.length };
  }

  leaveQueue(playerRef: string): boolean {
    const idx = this.queue.findIndex(e => e.playerRef === playerRef);
    if (idx < 0) return false;
    this.queue.splice(idx, 1);
    return true;
  }

  getQueueSize(): number {
    return this.queue.length;
  }

  getQueuePlayers(): string[] {
    return this.queue.map(e => e.playerRef);
  }

  private checkTimeout() {
    if (this.queue.length < MIN_PLAYERS) return;
    const oldest = this.queue[0];
    if (Date.now() - oldest.joinedAtMs >= QUEUE_TIMEOUT_MS) {
      this.startMatch();
    }
  }

  private startMatch() {
    const players = this.queue.splice(0, MAX_PLAYERS);
    const refs = players.map(p => p.playerRef);
    const match = createMatchState(refs);
    this.onMatchFound(match, refs);
  }

  destroy() {
    if (this.checkInterval) clearInterval(this.checkInterval);
  }
}
