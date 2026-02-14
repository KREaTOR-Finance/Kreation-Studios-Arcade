import { Router, Request, Response } from "express";
import type { Lucky8Store } from "../lucky8/store.js";
import type { CreditsStore } from "../credits/store.js";
import type { DrawScheduler } from "../lucky8/scheduler.js";
import type { WsHub } from "../server/ws.js";
import { RateLimiter } from "../security/rateLimiter.js";
import { validateTicketNumbers } from "../lucky8/engine.js";

const TICKET_PRICE = {
  hourly: 1,
  daily: 10,
};

export function registerLucky8Routes(
  app: Router,
  deps: {
    store: Lucky8Store;
    credits: CreditsStore;
    scheduler: DrawScheduler;
    hub: WsHub;
    limiter: RateLimiter;
  }
) {
  const { store, credits, scheduler, hub, limiter } = deps;

  // GET /api/lucky8/current - Get current stats for both draws
  app.get("/api/lucky8/current", async (req: Request, res: Response) => {
    try {
      const stats = scheduler.getStats();
      const currentDraws = await Promise.all(
        stats.map(async (s) => {
          // Get current draw for this type
          const draws = await store.getRecentDraws(1);
          const draw = draws.find(d => d.status === "OPEN");
          
          if (!draw) return null;
          
          const tickets = await store.getTicketsForDraw(draw.id);
          const ticketSales = tickets.reduce((sum, t) => sum + (t.pointsPaid || 0), 0);
          
          return {
            drawType: s.drawType,
            drawId: draw.id,
            drawTimeMs: draw.drawTimeMs,
            totalPot: s.housePurse + s.rolloverAmount + ticketSales,
            housePurse: s.housePurse,
            rolloverAmount: s.rolloverAmount,
            ticketSales,
            ticketsSold: tickets.length,
            noWinStreak: s.noWinStreak,
            ticketPrice: TICKET_PRICE[s.drawType as "hourly" | "daily"],
          };
        })
      );
      
      res.json({ 
        success: true,
        draws: currentDraws.filter(Boolean) 
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // GET /api/lucky8/draws/recent - Get recent draws
  app.get("/api/lucky8/draws/recent", async (req: Request, res: Response) => {
    try {
      const limit = Math.min(parseInt(req.query.limit as string) || 10, 50);
      const draws = await store.getRecentDraws(limit);
      
      res.json({ 
        success: true,
        draws 
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // POST /api/lucky8/ticket - Buy a ticket
  app.post("/api/lucky8/ticket", async (req: Request, res: Response) => {
    try {
      // Rate limit
      const clientId = req.ip || "anonymous";
      if (!limiter.allow(clientId, 10, 60000)) {
        return res.status(429).json({ error: "Rate limit exceeded" });
      }

      const { drawId, numbers, playerRef, walletPubkey } = req.body;

      if (!drawId || !numbers || !playerRef) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      // Validate numbers
      const validationError = validateTicketNumbers(numbers);
      if (validationError) {
        return res.status(400).json({ error: validationError });
      }

      // Get draw
      const draw = await store.getDraw(drawId);
      if (!draw) {
        return res.status(404).json({ error: "Draw not found" });
      }
      if (draw.status !== "OPEN") {
        return res.status(400).json({ error: "Draw is not open" });
      }

      // Determine ticket price based on draw timing
      const isDaily = new Date(draw.drawTimeMs).getUTCHours() === 0;
      const ticketPrice = isDaily ? TICKET_PRICE.daily : TICKET_PRICE.hourly;

      // Check player credits
      const balance = await credits.getBalance(playerRef);
      if (balance < ticketPrice) {
        return res.status(400).json({ error: "Insufficient credits" });
      }

      // Deduct credits
      await credits.addLedger({
        playerRef,
        deltaSessions: -ticketPrice,
        reason: "consume",
        source: "system",
        externalRef: `lucky8-ticket-${drawId}`,
        meta: { game: "lucky8", drawId, numbers },
      });

      // Create ticket
      const ticket = {
        id: crypto.randomUUID(),
        drawId,
        playerRef,
        walletPubkey: walletPubkey || null,
        numbers,
        pointsPaid: ticketPrice,
        matches: null,
        hasBonus: false,
        prizeWon: 0,
        createdAtMs: Date.now(),
      };

      await store.addTicket(ticket);
      
      // Add to prize pool
      await store.addToPool(drawId, ticketPrice);

      res.json({
        success: true,
        ticketId: ticket.id,
        drawId,
        numbers,
        ticketPrice,
        message: "Ticket purchased successfully",
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // GET /api/lucky8/my-tickets - Get player's tickets
  app.get("/api/lucky8/my-tickets", async (req: Request, res: Response) => {
    try {
      const playerRef = req.query.playerRef as string;
      if (!playerRef) {
        return res.status(400).json({ error: "Missing playerRef" });
      }

      const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
      const tickets = await store.getPlayerTickets(playerRef, limit);

      res.json({
        success: true,
        tickets,
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // GET /api/lucky8/draw/:drawId/tickets - Get tickets for a draw
  app.get("/api/lucky8/draw/:drawId/tickets", async (req: Request, res: Response) => {
    try {
      const { drawId } = req.params;
      const tickets = await store.getTicketsForDraw(drawId);
      
      res.json({
        success: true,
        tickets,
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // GET /api/lucky8/stats - Get scheduler stats
  app.get("/api/lucky8/stats", (req: Request, res: Response) => {
    try {
      const stats = scheduler.getStats();
      res.json({
        success: true,
        stats,
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Admin: Trigger draw manually
  app.post("/api/admin/lucky8/trigger-draw", async (req: Request, res: Response) => {
    try {
      const adminToken = req.headers["x-admin-token"];
      if (adminToken !== process.env.ADMIN_TOKEN) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const { drawType } = req.body;
      if (drawType !== "hourly" && drawType !== "daily") {
        return res.status(400).json({ error: "Invalid draw type" });
      }

      // Note: This would need to be implemented in the scheduler
      res.json({
        success: true,
        message: "Manual draw trigger not implemented in this version",
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });
}
