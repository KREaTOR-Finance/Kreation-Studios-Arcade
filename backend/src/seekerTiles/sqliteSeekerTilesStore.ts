import Database from "better-sqlite3";
import { randomUUID } from "node:crypto";
import type { SeekerTilesStore, SeekerMoveRecord, MatchSummary } from "./store.js";
import type { MatchState } from "./engine.js";

export class SqliteSeekerTilesStore implements SeekerTilesStore {
  private db: Database.Database;

  constructor(dbPath: string) {
    this.db = new Database(dbPath);
    this.db.pragma("journal_mode = WAL");
  }

  migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS seeker_matches (
        id TEXT PRIMARY KEY,
        status TEXT NOT NULL DEFAULT 'WAITING',
        grid_json TEXT NOT NULL,
        turn_number INTEGER NOT NULL DEFAULT 0,
        max_turns INTEGER NOT NULL DEFAULT 20,
        ante_points INTEGER NOT NULL DEFAULT 10,
        created_at_ms INTEGER NOT NULL,
        started_at_ms INTEGER,
        ended_at_ms INTEGER,
        winner_id TEXT
      );
      CREATE TABLE IF NOT EXISTS seeker_players (
        match_id TEXT NOT NULL,
        player_ref TEXT NOT NULL,
        points INTEGER NOT NULL DEFAULT 100,
        status TEXT NOT NULL DEFAULT 'ALIVE',
        color INTEGER NOT NULL,
        consecutive_safe INTEGER NOT NULL DEFAULT 0,
        last_stolen_turn INTEGER NOT NULL DEFAULT -1,
        joined_at_ms INTEGER NOT NULL,
        PRIMARY KEY(match_id, player_ref)
      );
      CREATE TABLE IF NOT EXISTS seeker_moves (
        id TEXT PRIMARY KEY,
        match_id TEXT NOT NULL,
        player_ref TEXT NOT NULL,
        turn_number INTEGER NOT NULL,
        tile_index INTEGER NOT NULL,
        tile_type TEXT NOT NULL,
        points_change INTEGER NOT NULL DEFAULT 0,
        steal_target TEXT,
        created_at_ms INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_seeker_moves_match ON seeker_moves(match_id);
    `);
  }

  async createMatch(match: MatchState): Promise<void> {
    const tx = this.db.transaction(() => {
      this.db.prepare(`
        INSERT INTO seeker_matches (id, status, grid_json, turn_number, max_turns, ante_points, created_at_ms, started_at_ms, ended_at_ms, winner_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        match.id, match.status, JSON.stringify(match.grid),
        match.turnNumber, match.maxTurns, match.antePoints,
        match.createdAtMs, match.startedAtMs, match.endedAtMs, match.winnerId
      );
      for (const p of match.players) {
        this.db.prepare(`
          INSERT INTO seeker_players (match_id, player_ref, points, status, color, consecutive_safe, last_stolen_turn, joined_at_ms)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(match.id, p.playerRef, p.points, p.status, p.color, p.consecutiveSafe, p.lastStolenTurn, match.createdAtMs);
      }
    });
    tx();
  }

  async getMatch(id: string): Promise<MatchState | null> {
    const row = this.db.prepare("SELECT * FROM seeker_matches WHERE id = ?").get(id) as any;
    if (!row) return null;
    const players = (this.db.prepare("SELECT * FROM seeker_players WHERE match_id = ?").all(id) as any[]).map(p => ({
      playerRef: p.player_ref,
      points: p.points,
      status: p.status,
      color: p.color,
      consecutiveSafe: p.consecutive_safe,
      lastStolenTurn: p.last_stolen_turn,
    }));
    return {
      id: row.id,
      grid: JSON.parse(row.grid_json),
      players,
      turnNumber: row.turn_number,
      maxTurns: row.max_turns,
      antePoints: row.ante_points,
      status: row.status,
      createdAtMs: row.created_at_ms,
      startedAtMs: row.started_at_ms,
      endedAtMs: row.ended_at_ms,
      winnerId: row.winner_id,
    };
  }

  async updateMatch(match: MatchState): Promise<void> {
    const tx = this.db.transaction(() => {
      this.db.prepare(`
        UPDATE seeker_matches SET status=?, grid_json=?, turn_number=?, ended_at_ms=?, winner_id=? WHERE id=?
      `).run(match.status, JSON.stringify(match.grid), match.turnNumber, match.endedAtMs, match.winnerId, match.id);
      for (const p of match.players) {
        this.db.prepare(`
          UPDATE seeker_players SET points=?, status=?, consecutive_safe=?, last_stolen_turn=? WHERE match_id=? AND player_ref=?
        `).run(p.points, p.status, p.consecutiveSafe, p.lastStolenTurn, match.id, p.playerRef);
      }
    });
    tx();
  }

  async recordMove(move: Omit<SeekerMoveRecord, "id" | "createdAtMs">): Promise<SeekerMoveRecord> {
    const full: SeekerMoveRecord = { ...move, id: randomUUID(), createdAtMs: Date.now() };
    this.db.prepare(`
      INSERT INTO seeker_moves (id, match_id, player_ref, turn_number, tile_index, tile_type, points_change, steal_target, created_at_ms)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(full.id, full.matchId, full.playerRef, full.turnNumber, full.tileIndex, full.tileType, full.pointsChange, full.stealTarget, full.createdAtMs);
    return full;
  }

  async getMatchHistory(playerRef: string, limit = 20): Promise<MatchSummary[]> {
    const rows = this.db.prepare(`
      SELECT m.id, m.status, m.turn_number, m.winner_id, m.created_at_ms, m.ended_at_ms,
             (SELECT COUNT(*) FROM seeker_players WHERE match_id = m.id) as player_count
      FROM seeker_matches m
      JOIN seeker_players p ON p.match_id = m.id
      WHERE p.player_ref = ?
      ORDER BY m.created_at_ms DESC
      LIMIT ?
    `).all(playerRef, limit) as any[];
    return rows.map(r => ({
      id: r.id, status: r.status, turnNumber: r.turn_number,
      playerCount: r.player_count, winnerId: r.winner_id,
      createdAtMs: r.created_at_ms, endedAtMs: r.ended_at_ms,
    }));
  }

  async getLeaderboard(limit = 20): Promise<Array<{ playerRef: string; wins: number; gamesPlayed: number }>> {
    const rows = this.db.prepare(`
      SELECT player_ref,
             SUM(CASE WHEN m.winner_id = p.player_ref THEN 1 ELSE 0 END) as wins,
             COUNT(*) as games_played
      FROM seeker_players p
      JOIN seeker_matches m ON m.id = p.match_id
      WHERE m.status = 'ENDED'
      GROUP BY player_ref
      ORDER BY wins DESC
      LIMIT ?
    `).all(limit) as any[];
    return rows.map(r => ({ playerRef: r.player_ref, wins: r.wins, gamesPlayed: r.games_played }));
  }

  async getHighScore(playerRef: string): Promise<number> {
    const row = this.db.prepare(`
      SELECT MAX(p.points) as high_score
      FROM seeker_players p
      JOIN seeker_matches m ON m.id = p.match_id
      WHERE p.player_ref = ? AND m.status = 'ENDED'
    `).get(playerRef) as any;
    return row?.high_score ?? 0;
  }
}
