import { randomUUID } from "node:crypto";
import { generateDrawNumbers } from "./engine.js";
import type { Lucky8Store, Lucky8Draw, Lucky8Ticket } from "./store.js";
import type { CreditsStore } from "../credits/store.js";
import type { WsHub } from "../server/ws.js";

const CHECK_INTERVAL_MS = 30_000; // Check every 30 seconds
const CLOSING_WARNING_MS = 5 * 60 * 1000; // 5 minutes before draw

// House purse amounts (in points)
const HOUSE_PURSE = {
  hourly: 10000,
  daily: 100000,
};

// Ticket prices (in credits)
const TICKET_PRICE = {
  hourly: 1,
  daily: 10,
};

type DrawType = "hourly" | "daily";

interface DrawState {
  draw: Lucky8Draw;
  ticketSales: number; // Total ticket sales amount
  rolloverIn: number;  // Rollover from previous draw
}

export class DrawScheduler {
  private store: Lucky8Store;
  private credits: CreditsStore;
  private hub: WsHub;
  private interval: ReturnType<typeof setInterval> | null = null;
  private warningSent = new Set<string>();
  
  // Separate rollover pools for hourly and daily
  private rolloverPools: Map<DrawType, number> = new Map([
    ["hourly", 0],
    ["daily", 0],
  ]);
  
  // Track consecutive no-win draws
  private noWinStreak: Map<DrawType, number> = new Map([
    ["hourly", 0],
    ["daily", 0],
  ]);

  constructor(store: Lucky8Store, credits: CreditsStore, hub: WsHub) {
    this.store = store;
    this.credits = credits;
    this.hub = hub;
  }

  async start() {
    console.log("[Lucky8] Starting progressive pot scheduler...");
    
    // Ensure we have draws for both types
    await this.ensureDraw("hourly");
    await this.ensureDraw("daily");

    this.interval = setInterval(() => this.tick(), CHECK_INTERVAL_MS);
    this.tick(); // Run immediately
  }

  stop() {
    if (this.interval) clearInterval(this.interval);
    console.log("[Lucky8] Scheduler stopped");
  }

  private async ensureDraw(drawType: DrawType) {
    const current = await this.getCurrentDraw(drawType);
    if (!current) {
      await this.createNextDraw(drawType);
    }
  }

  private async tick() {
    try {
      // Check both hourly and daily draws
      await this.checkDraw("hourly");
      await this.checkDraw("daily");
    } catch (err) {
      console.error("[Lucky8Scheduler] tick error:", err);
    }
  }

  private async checkDraw(drawType: DrawType) {
    const draw = await this.getCurrentDraw(drawType);
    if (!draw) {
      await this.createNextDraw(drawType);
      return;
    }

    const now = Date.now();
    const timeRemaining = draw.drawTimeMs - now;

    // 5-minute warning
    if (timeRemaining <= CLOSING_WARNING_MS && !this.warningSent.has(draw.id)) {
      this.warningSent.add(draw.id);
      this.broadcastAll({
        type: "L8_CLOSING",
        drawId: draw.id,
        drawType,
        minutesLeft: Math.ceil(timeRemaining / 60_000),
      });
    }

    // Calculate current pot (house + rollover + ticket sales)
    const rolloverIn = this.rolloverPools.get(drawType) || 0;
    const ticketSales = await this.getTicketSales(draw.id);
    const totalPot = HOUSE_PURSE[drawType] + rolloverIn + ticketSales;

    // Broadcast pool update
    this.broadcastAll({
      type: "L8_POOL_UPDATE",
      drawId: draw.id,
      drawType,
      poolSize: totalPot,
      housePurse: HOUSE_PURSE[drawType],
      rolloverAmount: rolloverIn,
      ticketSales,
      timeRemainingMs: Math.max(0, timeRemaining),
      noWinStreak: this.noWinStreak.get(drawType) || 0,
    });

    // Time to draw!
    if (now >= draw.drawTimeMs) {
      await this.executeDraw(draw.id, drawType);
    }
  }

  private async executeDraw(drawId: string, drawType: DrawType) {
    const draw = await this.store.getDraw(drawId);
    if (!draw || draw.status !== "OPEN") return;

    console.log(`[Lucky8] Executing ${drawType} draw #${drawId}...`);

    // Close ticket sales
    draw.status = "CLOSED";
    await this.store.updateDraw(draw);

    this.broadcastAll({ type: "L8_DRAW_START", drawId, drawType });

    // Generate winning numbers (8 numbers 1-50)
    const result = generateDrawNumbers();
    draw.numbers = result.numbers;
    draw.bonusNumber = result.bonus;

    // Get all tickets for this draw
    const tickets = await this.store.getTicketsForDraw(drawId);
    
    // Calculate total pot
    const rolloverIn = this.rolloverPools.get(drawType) || 0;
    const ticketSales = await this.getTicketSales(drawId);
    const totalPot = HOUSE_PURSE[drawType] + rolloverIn + ticketSales;

    // Find winners (must match ALL 8 numbers)
    const winners: Array<{ ticket: Lucky8Ticket; matchedNumbers: number[] }> = [];
    const drawnSet = new Set(result.numbers);
    
    for (const ticket of tickets) {
      const matched = ticket.numbers.filter(n => drawnSet.has(n));
      if (matched.length === 8) {
        winners.push({ ticket, matchedNumbers: matched });
      }
    }

    // Process winners or rollover
    if (winners.length > 0) {
      // Split pot among all winners
      const prizePerWinner = Math.floor(totalPot / winners.length);
      
      for (const { ticket } of winners) {
        await this.store.updateTicketResult(ticket.id, 8, false, prizePerWinner);
        
        // Award points to winner (unified with PrintR/SeekerTiles)
        try {
          await this.credits.addLedger({
            playerRef: ticket.playerRef,
            deltaSessions: prizePerWinner,
            reason: "adjustment",
            source: "system",
            externalRef: `lucky8-win-${drawId}-${ticket.id}`,
            meta: { 
              game: "lucky8", 
              drawId, 
              drawType,
              matches: 8,
              prize: prizePerWinner,
              winnersCount: winners.length 
            },
          });
        } catch (err) {
          console.error(`[Lucky8] Failed to credit prize to ${ticket.playerRef}:`, err);
        }

        // Notify winner
        this.hub.sendToPlayer(ticket.playerRef, {
          type: "L8_WINNER",
          drawId,
          ticketId: ticket.id,
          matches: 8,
          prize: prizePerWinner,
          totalPot,
        });
      }

      // Reset rollover and streak
      this.rolloverPools.set(drawType, 0);
      this.noWinStreak.set(drawType, 0);
      
      console.log(`[Lucky8] ${drawType} draw won! ${winners.length} winner(s) split ${totalPot} points`);
      
      // Update draw record
      draw.status = "DRAWN";
      await this.store.updateDraw(draw);
      
      // Broadcast results
      this.broadcastAll({
        type: "L8_DRAW_RESULT",
        drawId,
        drawType,
        numbers: result.numbers,
        bonus: result.bonus,
        totalPot,
        winners: winners.map(w => ({
          playerRef: w.ticket.playerRef,
          prize: prizePerWinner,
        })),
        rollover: false,
      });

    } else {
      // No winners - rollover ticket sales to next draw
      const rolloverAmount = ticketSales; // Only ticket sales roll, not house purse
      this.rolloverPools.set(drawType, rolloverAmount);
      this.noWinStreak.set(drawType, (this.noWinStreak.get(drawType) || 0) + 1);
      
      console.log(`[Lucky8] ${drawType} draw no winner. ${rolloverAmount} points rolled over.`);
      
      // Update all tickets as non-winners
      for (const ticket of tickets) {
        const matched = ticket.numbers.filter(n => drawnSet.has(n)).length;
        await this.store.updateTicketResult(ticket.id, matched, false, 0);
      }
      
      // Update draw record
      draw.status = "DRAWN";
      await this.store.updateDraw(draw);
      
      // Broadcast rollover
      this.broadcastAll({
        type: "L8_DRAW_RESULT",
        drawId,
        drawType,
        numbers: result.numbers,
        bonus: result.bonus,
        totalPot,
        winners: [],
        rollover: true,
        rolloverAmount,
        nextPotEstimate: HOUSE_PURSE[drawType] + rolloverAmount,
      });
    }

    this.warningSent.delete(drawId);
    
    // Create next draw
    await this.createNextDraw(drawType);
  }

  private async createNextDraw(drawType: DrawType): Promise<Lucky8Draw> {
    const rolloverAmount = this.rolloverPools.get(drawType) || 0;
    const housePurse = HOUSE_PURSE[drawType];
    const initialPot = housePurse + rolloverAmount;
    
    const now = new Date();
    let drawTimeMs: number;
    
    if (drawType === "hourly") {
      // Next hour boundary
      const next = new Date(now);
      next.setMinutes(0, 0, 0);
      next.setHours(next.getHours() + 1);
      drawTimeMs = next.getTime();
    } else {
      // Next midnight UTC
      const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0));
      drawTimeMs = next.getTime();
    }

    const draw: Lucky8Draw = {
      id: randomUUID(),
      drawTimeMs,
      numbers: null,
      bonusNumber: null,
      status: "OPEN",
      prizePool: initialPot, // Show initial pot (house + rollover)
      createdAtMs: Date.now(),
    };
    
    await this.store.createDraw(draw);
    
    console.log(`[Lucky8] Created ${drawType} draw ${draw.id} with pot ${initialPot} points`);
    
    this.broadcastAll({
      type: "L8_NEW_DRAW",
      drawId: draw.id,
      drawType,
      drawTimeMs,
      initialPot,
      housePurse,
      rolloverAmount,
    });
    
    return draw;
  }

  private async getCurrentDraw(drawType: DrawType): Promise<Lucky8Draw | null> {
    // Get the most recent open draw
    const draws = await this.store.getRecentDraws(5);
    const openDraw = draws.find(d => d.status === "OPEN");
    return openDraw || null;
  }

  private async getTicketSales(drawId: string): Promise<number> {
    const tickets = await this.store.getTicketsForDraw(drawId);
    return tickets.reduce((sum, t) => sum + (t.pointsPaid || 0), 0);
  }

  // Get current stats for both draw types
  getStats(): Array<{
    drawType: DrawType;
    rolloverAmount: number;
    noWinStreak: number;
    housePurse: number;
  }> {
    return [
      {
        drawType: "hourly",
        rolloverAmount: this.rolloverPools.get("hourly") || 0,
        noWinStreak: this.noWinStreak.get("hourly") || 0,
        housePurse: HOUSE_PURSE.hourly,
      },
      {
        drawType: "daily",
        rolloverAmount: this.rolloverPools.get("daily") || 0,
        noWinStreak: this.noWinStreak.get("daily") || 0,
        housePurse: HOUSE_PURSE.daily,
      },
    ];
  }

  private broadcastAll(event: any) {
    const payload = JSON.stringify(event);
    for (const c of this.hub.getClients()) {
      if (c.roomSubs?.has("lucky8")) {
        c.ws.send(payload);
      }
    }
  }
}
