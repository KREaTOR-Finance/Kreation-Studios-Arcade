import { randomInt } from "node:crypto";

export type DrawResult = {
  numbers: number[];  // 8 unique numbers 1-50
  bonus: number;      // 1 extra number 1-50 not in main set
};

export type TicketMatch = {
  matches: number;
  hasBonus: boolean;
};

export type PrizeDistribution = {
  ticketId: string;
  playerRef: string;
  matches: number;
  hasBonus: boolean;
  prize: number;
};

/** Generate 8 unique numbers (1-50) + 1 bonus number not in the main set. */
export function generateDrawNumbers(): DrawResult {
  const pool = Array.from({ length: 50 }, (_, i) => i + 1);

  // Fisher-Yates to pick 9 unique numbers
  for (let i = pool.length - 1; i > 0; i--) {
    const j = randomInt(0, i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const numbers = pool.slice(0, 8).sort((a, b) => a - b);
  const bonus = pool[8]; // 9th unique number

  return { numbers, bonus };
}

/** Calculate how many of a ticket's numbers match the drawn numbers + bonus. */
export function calculateMatches(
  ticketNumbers: number[],
  drawnNumbers: number[],
  bonus: number
): TicketMatch {
  const drawnSet = new Set(drawnNumbers);
  const matches = ticketNumbers.filter(n => drawnSet.has(n)).length;
  const hasBonus = ticketNumbers.includes(bonus);
  return { matches, hasBonus };
}

/**
 * Calculate prizes for all tickets in a draw.
 * Prize pool split: 8/8 = 70%, 7/8 = 20%, 6/8 = 10%
 * Bonus match doubles prize (except 8/8 jackpot).
 * Multiple winners in a tier split that tier's allocation equally.
 */
export function calculatePrizes(
  prizePool: number,
  tickets: Array<{ ticketId: string; playerRef: string; numbers: number[] }>,
  drawn: DrawResult
): PrizeDistribution[] {
  const results: PrizeDistribution[] = [];

  const tier8: typeof tickets = [];
  const tier7: typeof tickets = [];
  const tier6: typeof tickets = [];
  const allMatches: Map<string, TicketMatch> = new Map();

  for (const ticket of tickets) {
    const match = calculateMatches(ticket.numbers, drawn.numbers, drawn.bonus);
    allMatches.set(ticket.ticketId, match);

    if (match.matches >= 8) tier8.push(ticket);
    else if (match.matches >= 7) tier7.push(ticket);
    else if (match.matches >= 6) tier6.push(ticket);
  }

  const pool8 = Math.floor(prizePool * 0.70);
  const pool7 = Math.floor(prizePool * 0.20);
  const pool6 = Math.floor(prizePool * 0.10);

  function distributeTier(tierTickets: typeof tickets, tierPool: number, isJackpot: boolean) {
    if (tierTickets.length === 0) return;
    const perTicket = Math.floor(tierPool / tierTickets.length);
    for (const t of tierTickets) {
      const match = allMatches.get(t.ticketId)!;
      // Bonus doubles prize, except for 8/8 jackpot
      const multiplier = (!isJackpot && match.hasBonus) ? 2 : 1;
      results.push({
        ticketId: t.ticketId,
        playerRef: t.playerRef,
        matches: match.matches,
        hasBonus: match.hasBonus,
        prize: perTicket * multiplier,
      });
    }
  }

  distributeTier(tier8, pool8, true);
  distributeTier(tier7, pool7, false);
  distributeTier(tier6, pool6, false);

  // Non-winners get 0
  for (const ticket of tickets) {
    if (!results.some(r => r.ticketId === ticket.ticketId)) {
      const match = allMatches.get(ticket.ticketId)!;
      results.push({
        ticketId: ticket.ticketId,
        playerRef: ticket.playerRef,
        matches: match.matches,
        hasBonus: match.hasBonus,
        prize: 0,
      });
    }
  }

  return results;
}

/** Get the next hour boundary in ms. */
export function getNextDrawTime(): number {
  const now = new Date();
  const next = new Date(now);
  next.setMinutes(0, 0, 0);
  next.setHours(next.getHours() + 1);
  return next.getTime();
}

/** Validate ticket numbers: 8 unique integers 1-50. */
export function validateTicketNumbers(numbers: number[]): string | null {
  if (!Array.isArray(numbers) || numbers.length !== 8) return "Must select exactly 8 numbers";
  const unique = new Set(numbers);
  if (unique.size !== 8) return "Numbers must be unique";
  for (const n of numbers) {
    if (!Number.isInteger(n) || n < 1 || n > 50) return "Numbers must be integers 1-50";
  }
  return null;
}
