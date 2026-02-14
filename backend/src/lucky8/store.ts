export type Lucky8Draw = {
  id: string;
  drawTimeMs: number;
  numbers: number[] | null;
  bonusNumber: number | null;
  status: "OPEN" | "CLOSED" | "DRAWN";
  prizePool: number;
  createdAtMs: number;
};

export type Lucky8Ticket = {
  id: string;
  drawId: string;
  playerRef: string;
  numbers: number[];
  pointsPaid: number;
  matches: number | null;
  hasBonus: boolean;
  prizeWon: number;
  createdAtMs: number;
};

export interface Lucky8Store {
  createDraw(draw: Lucky8Draw): Promise<void>;
  getDraw(id: string): Promise<Lucky8Draw | null>;
  updateDraw(draw: Lucky8Draw): Promise<void>;
  getCurrentDraw(): Promise<Lucky8Draw | null>;
  getRecentDraws(limit?: number): Promise<Lucky8Draw[]>;
  addTicket(ticket: Lucky8Ticket): Promise<void>;
  getTicketsForDraw(drawId: string): Promise<Lucky8Ticket[]>;
  getPlayerTickets(playerRef: string, limit?: number): Promise<Lucky8Ticket[]>;
  getPlayerTicketCountForDraw(playerRef: string, drawId: string): Promise<number>;
  updateTicketResult(ticketId: string, matches: number, hasBonus: boolean, prizeWon: number): Promise<void>;
  addToPool(drawId: string, amount: number): Promise<void>;
}
