import Database from "better-sqlite3";
import type { Lucky8Store, Lucky8Draw, Lucky8Ticket } from "./store.js";

export class SqliteLucky8Store implements Lucky8Store {
  private db: Database.Database;

  constructor(dbPath: string) {
    this.db = new Database(dbPath);
    this.db.pragma("journal_mode = WAL");
  }

  migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS lucky8_draws (
        id TEXT PRIMARY KEY,
        draw_time_ms INTEGER NOT NULL,
        numbers_json TEXT,
        bonus_number INTEGER,
        status TEXT NOT NULL DEFAULT 'OPEN',
        prize_pool INTEGER NOT NULL DEFAULT 0,
        created_at_ms INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS lucky8_tickets (
        id TEXT PRIMARY KEY,
        draw_id TEXT NOT NULL,
        player_ref TEXT NOT NULL,
        numbers_json TEXT NOT NULL,
        points_paid INTEGER NOT NULL,
        matches INTEGER,
        has_bonus INTEGER DEFAULT 0,
        prize_won INTEGER DEFAULT 0,
        created_at_ms INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_lucky8_tickets_draw ON lucky8_tickets(draw_id);
      CREATE INDEX IF NOT EXISTS idx_lucky8_tickets_player ON lucky8_tickets(player_ref);
    `);
  }

  async createDraw(draw: Lucky8Draw): Promise<void> {
    this.db.prepare(`
      INSERT INTO lucky8_draws (id, draw_time_ms, numbers_json, bonus_number, status, prize_pool, created_at_ms)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      draw.id, draw.drawTimeMs,
      draw.numbers ? JSON.stringify(draw.numbers) : null,
      draw.bonusNumber, draw.status, draw.prizePool, draw.createdAtMs
    );
  }

  async getDraw(id: string): Promise<Lucky8Draw | null> {
    const row = this.db.prepare("SELECT * FROM lucky8_draws WHERE id = ?").get(id) as any;
    return row ? this.rowToDraw(row) : null;
  }

  async updateDraw(draw: Lucky8Draw): Promise<void> {
    this.db.prepare(`
      UPDATE lucky8_draws SET draw_time_ms=?, numbers_json=?, bonus_number=?, status=?, prize_pool=? WHERE id=?
    `).run(
      draw.drawTimeMs,
      draw.numbers ? JSON.stringify(draw.numbers) : null,
      draw.bonusNumber, draw.status, draw.prizePool, draw.id
    );
  }

  async getCurrentDraw(): Promise<Lucky8Draw | null> {
    const row = this.db.prepare(
      "SELECT * FROM lucky8_draws WHERE status = 'OPEN' ORDER BY draw_time_ms ASC LIMIT 1"
    ).get() as any;
    return row ? this.rowToDraw(row) : null;
  }

  async getRecentDraws(limit = 20): Promise<Lucky8Draw[]> {
    const rows = this.db.prepare(
      "SELECT * FROM lucky8_draws WHERE status = 'DRAWN' ORDER BY draw_time_ms DESC LIMIT ?"
    ).all(limit) as any[];
    return rows.map(r => this.rowToDraw(r));
  }

  async addTicket(ticket: Lucky8Ticket): Promise<void> {
    this.db.prepare(`
      INSERT INTO lucky8_tickets (id, draw_id, player_ref, numbers_json, points_paid, matches, has_bonus, prize_won, created_at_ms)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      ticket.id, ticket.drawId, ticket.playerRef,
      JSON.stringify(ticket.numbers), ticket.pointsPaid,
      ticket.matches, ticket.hasBonus ? 1 : 0, ticket.prizeWon,
      ticket.createdAtMs
    );
  }

  async getTicketsForDraw(drawId: string): Promise<Lucky8Ticket[]> {
    const rows = this.db.prepare("SELECT * FROM lucky8_tickets WHERE draw_id = ?").all(drawId) as any[];
    return rows.map(r => this.rowToTicket(r));
  }

  async getPlayerTickets(playerRef: string, limit = 50): Promise<Lucky8Ticket[]> {
    const rows = this.db.prepare(
      "SELECT * FROM lucky8_tickets WHERE player_ref = ? ORDER BY created_at_ms DESC LIMIT ?"
    ).all(playerRef, limit) as any[];
    return rows.map(r => this.rowToTicket(r));
  }

  async getPlayerTicketCountForDraw(playerRef: string, drawId: string): Promise<number> {
    const row = this.db.prepare(
      "SELECT COUNT(*) as cnt FROM lucky8_tickets WHERE player_ref = ? AND draw_id = ?"
    ).get(playerRef, drawId) as any;
    return row?.cnt ?? 0;
  }

  async updateTicketResult(ticketId: string, matches: number, hasBonus: boolean, prizeWon: number): Promise<void> {
    this.db.prepare(
      "UPDATE lucky8_tickets SET matches=?, has_bonus=?, prize_won=? WHERE id=?"
    ).run(matches, hasBonus ? 1 : 0, prizeWon, ticketId);
  }

  async addToPool(drawId: string, amount: number): Promise<void> {
    this.db.prepare(
      "UPDATE lucky8_draws SET prize_pool = prize_pool + ? WHERE id = ?"
    ).run(amount, drawId);
  }

  private rowToDraw(row: any): Lucky8Draw {
    return {
      id: row.id,
      drawTimeMs: row.draw_time_ms,
      numbers: row.numbers_json ? JSON.parse(row.numbers_json) : null,
      bonusNumber: row.bonus_number,
      status: row.status,
      prizePool: row.prize_pool,
      createdAtMs: row.created_at_ms,
    };
  }

  private rowToTicket(row: any): Lucky8Ticket {
    return {
      id: row.id,
      drawId: row.draw_id,
      playerRef: row.player_ref,
      numbers: JSON.parse(row.numbers_json),
      pointsPaid: row.points_paid,
      matches: row.matches,
      hasBonus: !!row.has_bonus,
      prizeWon: row.prize_won ?? 0,
      createdAtMs: row.created_at_ms,
    };
  }
}
