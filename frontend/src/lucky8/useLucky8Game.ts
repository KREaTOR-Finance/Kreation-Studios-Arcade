import { useState, useEffect, useCallback, useRef } from "react";
import { apiPost, apiGet, API_BASE } from "../network/httpClient";
import { WsClient, getWsPlayerId } from "../network/wsClient";

export type Lucky8View = "home" | "builder" | "results" | "history" | "mytickets";

export type Lucky8DrawClient = {
  id: string;
  drawTimeMs: number;
  timeRemainingMs: number;
  prizePool: number;
  ticketCount: number;
  status: string;
};

export type Lucky8TicketClient = {
  id: string;
  drawId: string;
  numbers: number[];
  pointsPaid: number;
  matches: number | null;
  hasBonus: boolean;
  prizeWon: number;
  createdAtMs: number;
};

export type Lucky8DrawResult = {
  drawId: string;
  numbers: number[];
  bonus: number;
  winners: Array<{ playerRef: string; matches: number; hasBonus: boolean; prize: number }>;
  nextDrawId: string;
  nextDrawTimeMs: number;
};

type Lucky8State = {
  view: Lucky8View;
  currentDraw: Lucky8DrawClient | null;
  selectedNumbers: number[];
  myTickets: Lucky8TicketClient[];
  recentDraws: any[];
  lastResult: Lucky8DrawResult | null;
  error: string | null;
  loading: boolean;
};

const playerRef = "tg:demo";
const headers = { playerRef };

export function useLucky8Game() {
  const [state, setState] = useState<Lucky8State>({
    view: "home",
    currentDraw: null,
    selectedNumbers: [],
    myTickets: [],
    recentDraws: [],
    lastResult: null,
    error: null,
    loading: false,
  });

  const wsRef = useRef<WsClient | null>(null);
  const playerId = getWsPlayerId();

  // WS connection for live updates
  useEffect(() => {
    const ws = new WsClient();
    wsRef.current = ws;
    const wsBase = API_BASE.replace(/^http/, "ws");
    ws.connect(`${wsBase}?playerId=${playerId}`);
    ws.send({ type: "L8_SUBSCRIBE" });

    const unsub = ws.onEvent((ev: any) => {
      if (ev.type === "L8_POOL_UPDATE") {
        setState(s => s.currentDraw ? {
          ...s,
          currentDraw: { ...s.currentDraw!, prizePool: ev.poolSize, timeRemainingMs: ev.timeRemainingMs },
        } : s);
      }
      if (ev.type === "L8_DRAW_RESULT") {
        setState(s => ({
          ...s,
          lastResult: ev,
          view: "results",
        }));
      }
      if (ev.type === "L8_TICKET_RESULT") {
        setState(s => ({
          ...s,
          myTickets: s.myTickets.map(t =>
            t.id === ev.ticketId ? { ...t, matches: ev.matches, hasBonus: ev.hasBonus, prizeWon: ev.prize } : t
          ),
        }));
      }
    });

    return () => { unsub(); ws.close(); };
  }, [playerId]);

  // Poll current draw
  useEffect(() => {
    const fetch = () => {
      apiGet<any>("/api/lucky8/current-draw", headers)
        .then(r => {
          if (r.ok && r.draw) setState(s => ({ ...s, currentDraw: r.draw }));
        })
        .catch(() => {});
    };
    fetch();
    const iv = setInterval(fetch, 15_000);
    return () => clearInterval(iv);
  }, []);

  // Countdown timer
  useEffect(() => {
    const iv = setInterval(() => {
      setState(s => {
        if (!s.currentDraw) return s;
        const remaining = Math.max(0, s.currentDraw.drawTimeMs - Date.now());
        return { ...s, currentDraw: { ...s.currentDraw, timeRemainingMs: remaining } };
      });
    }, 1000);
    return () => clearInterval(iv);
  }, []);

  const navigate = useCallback((view: Lucky8View) => {
    setState(s => ({ ...s, view, error: null }));
    if (view === "mytickets") {
      apiGet<any>("/api/lucky8/my-tickets", headers)
        .then(r => setState(s => ({ ...s, myTickets: r.tickets ?? [] })))
        .catch(() => {});
    }
    if (view === "history") {
      apiGet<any>("/api/lucky8/history", headers)
        .then(r => setState(s => ({ ...s, recentDraws: r.draws ?? [] })))
        .catch(() => {});
    }
  }, []);

  const selectNumber = useCallback((n: number) => {
    setState(s => {
      if (s.selectedNumbers.includes(n)) {
        return { ...s, selectedNumbers: s.selectedNumbers.filter(x => x !== n) };
      }
      if (s.selectedNumbers.length >= 8) return s;
      return { ...s, selectedNumbers: [...s.selectedNumbers, n].sort((a, b) => a - b) };
    });
  }, []);

  const quickPick = useCallback(() => {
    const nums: number[] = [];
    while (nums.length < 8) {
      const n = Math.floor(Math.random() * 50) + 1;
      if (!nums.includes(n)) nums.push(n);
    }
    setState(s => ({ ...s, selectedNumbers: nums.sort((a, b) => a - b) }));
  }, []);

  const purchaseTicket = useCallback(async () => {
    if (state.selectedNumbers.length !== 8) return;
    setState(s => ({ ...s, loading: true, error: null }));
    try {
      const res = await apiPost<any>("/api/lucky8/tickets", { numbers: state.selectedNumbers }, headers);
      if (res.ok) {
        setState(s => ({ ...s, selectedNumbers: [], loading: false, error: null }));
        // Refresh tickets
        apiGet<any>("/api/lucky8/my-tickets", headers)
          .then(r => setState(s => ({ ...s, myTickets: r.tickets ?? [] })))
          .catch(() => {});
      } else {
        setState(s => ({ ...s, loading: false, error: res.error ?? "Purchase failed" }));
      }
    } catch (e: any) {
      setState(s => ({ ...s, loading: false, error: e.message }));
    }
  }, [state.selectedNumbers]);

  return { state, navigate, selectNumber, quickPick, purchaseTicket, playerId };
}
