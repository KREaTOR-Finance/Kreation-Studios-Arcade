import { useState, useEffect, useCallback, useRef } from "react";
import { apiPost, apiGet, API_BASE } from "../network/httpClient";
import { WsClient, getWsPlayerId } from "../network/wsClient";

export type SeekerView = "lobby" | "queue" | "game" | "result" | "history";

export type SeekerTileClient = {
  revealed: boolean;
  revealedBy: string | null;
  type?: string;
  value?: number;
};

export type SeekerPlayerClient = {
  playerRef: string;
  points: number;
  status: string;
  color: number;
};

export type SeekerMatchResult = {
  winner: string | null;
  scores: Array<{ playerRef: string; points: number; status: string }>;
  reason: string;
};

export type LastMoveResult = {
  tileIndex: number;
  tileType: string;
  pointsChange: number;
  eliminated: boolean;
};

type SeekerState = {
  view: SeekerView;
  mode: "solo" | "multi" | null;
  matchId: string | null;
  grid: SeekerTileClient[];
  // Multiplayer fields
  players: SeekerPlayerClient[];
  turnDeadlineMs: number;
  moveSubmitted: boolean;
  queueSize: number;
  result: SeekerMatchResult | null;
  // Single-player fields
  lastMoveResult: LastMoveResult | null;
  gameEnded: boolean;
  endReason: string | null;
  finalScore: number;
  highScore: number;
  // Shared
  myPoints: number;
  turnNumber: number;
  maxTurns: number;
  selectedTile: number | null;
  isLoading: boolean;
  error: string | null;
};

const playerRef = "tg:demo";
const headers = { playerRef };

export function useSeekerTilesGame() {
  const [state, setState] = useState<SeekerState>({
    view: "lobby",
    mode: null,
    matchId: null,
    grid: [],
    players: [],
    turnDeadlineMs: 0,
    moveSubmitted: false,
    queueSize: 0,
    result: null,
    lastMoveResult: null,
    gameEnded: false,
    endReason: null,
    finalScore: 0,
    highScore: 0,
    myPoints: 100,
    turnNumber: 0,
    maxTurns: 20,
    selectedTile: null,
    isLoading: false,
    error: null,
  });

  const stateRef = useRef(state);
  stateRef.current = state;

  const wsRef = useRef<WsClient | null>(null);
  const playerId = getWsPlayerId();

  // Connect WebSocket (for multiplayer)
  useEffect(() => {
    const ws = new WsClient();
    wsRef.current = ws;
    const wsBase = API_BASE.replace(/^http/, "ws");
    ws.connect(`${wsBase}?playerId=${playerId}`);

    const unsub = ws.onEvent((ev: any) => {
      if (ev.type === "ST_MATCH_FOUND") {
        setState(s => ({
          ...s,
          view: "game",
          mode: "multi",
          matchId: ev.matchId,
          players: ev.players,
          grid: Array(100).fill(null).map(() => ({ revealed: false, revealedBy: null })),
          moveSubmitted: false,
          selectedTile: null,
          error: null,
        }));
        ws.send({ type: "ST_SUBSCRIBE", matchId: ev.matchId });
      }

      if (ev.type === "ST_TURN_START") {
        setState(s => ({
          ...s,
          turnNumber: ev.turnNumber,
          turnDeadlineMs: ev.deadlineMs,
          moveSubmitted: false,
          selectedTile: null,
        }));
      }

      if (ev.type === "ST_TURN_RESULT") {
        setState(s => {
          const newGrid = [...s.grid];
          const newPlayers = [...s.players];
          for (const move of ev.moves) {
            newGrid[move.tileIndex] = {
              revealed: true,
              revealedBy: move.playerRef,
              type: move.tileType,
              value: move.pointsChange,
            };
            const pi = newPlayers.findIndex(p => p.playerRef === move.playerRef);
            if (pi >= 0 && !move.eliminated) {
              newPlayers[pi] = { ...newPlayers[pi], points: newPlayers[pi].points + move.pointsChange };
            }
            if (move.stealTarget) {
              const ti = newPlayers.findIndex(p => p.playerRef === move.stealTarget);
              if (ti >= 0) newPlayers[ti] = { ...newPlayers[ti], points: newPlayers[ti].points - move.stealAmount };
            }
          }
          for (const elim of ev.eliminations) {
            const ei = newPlayers.findIndex(p => p.playerRef === elim);
            if (ei >= 0) newPlayers[ei] = { ...newPlayers[ei], status: "ELIMINATED" };
          }
          const me = newPlayers.find(p => p.playerRef === playerId);
          return { ...s, grid: newGrid, players: newPlayers, myPoints: me?.points ?? s.myPoints };
        });
      }

      if (ev.type === "ST_MATCH_END") {
        setState(s => ({
          ...s,
          view: "result",
          result: { winner: ev.winner, scores: ev.scores, reason: ev.reason },
        }));
      }

      if (ev.type === "ST_PLAYER_ELIMINATED") {
        setState(s => {
          const newPlayers = s.players.map(p =>
            p.playerRef === ev.playerId ? { ...p, status: "ELIMINATED" } : p
          );
          return { ...s, players: newPlayers };
        });
      }
    });

    return () => { unsub(); ws.close(); };
  }, [playerId]);

  // Fetch high score when on lobby
  useEffect(() => {
    if (state.view === "lobby") {
      apiGet<any>("/api/seeker-tiles/high-score", headers)
        .then(r => {
          if (r.ok) setState(s => ({ ...s, highScore: r.highScore ?? 0 }));
        })
        .catch(() => {});
    }
  }, [state.view]);

  const navigate = useCallback((view: SeekerView) => {
    setState(s => ({ ...s, view, error: null, mode: view === "lobby" ? null : s.mode }));
  }, []);

  // ---- Single-Player Actions ----

  const startGame = useCallback(async () => {
    setState(s => ({ ...s, isLoading: true, error: null }));
    try {
      const res = await apiPost<any>("/api/seeker-tiles/start-game", {}, headers);
      if (res.ok) {
        setState(s => ({
          ...s,
          view: "game",
          mode: "solo",
          matchId: res.matchId,
          grid: res.match.grid,
          players: res.match.players,
          myPoints: res.match.players[0]?.points ?? 100,
          turnNumber: res.match.turnNumber,
          maxTurns: res.match.maxTurns,
          selectedTile: null,
          isLoading: false,
          lastMoveResult: null,
          gameEnded: false,
          endReason: null,
          finalScore: 0,
          error: null,
        }));
      } else {
        setState(s => ({ ...s, isLoading: false, error: res.error ?? "Failed to start game" }));
      }
    } catch (e: any) {
      setState(s => ({ ...s, isLoading: false, error: e.message }));
    }
  }, []);

  // ---- Multiplayer Actions ----

  const joinQueue = useCallback(async () => {
    try {
      const res = await apiPost<any>("/api/seeker-tiles/join-queue", {}, headers);
      if (res.ok) {
        setState(s => ({ ...s, view: "queue", mode: "multi", queueSize: res.queueSize ?? 1, error: null }));
      } else {
        setState(s => ({ ...s, error: res.error ?? "Failed to join queue" }));
      }
    } catch (e: any) {
      setState(s => ({ ...s, error: e.message }));
    }
  }, []);

  const leaveQueue = useCallback(async () => {
    try {
      await apiPost<any>("/api/seeker-tiles/leave-queue", {}, headers);
      setState(s => ({ ...s, view: "lobby", mode: null, error: null }));
    } catch {}
  }, []);

  // ---- Shared Actions ----

  const selectTile = useCallback((index: number) => {
    setState(s => {
      if (s.isLoading) return s;
      if (s.moveSubmitted) return s;
      if (s.grid[index]?.revealed) return s;
      return { ...s, selectedTile: index };
    });
  }, []);

  const confirmMove = useCallback(async () => {
    const cur = stateRef.current;
    if (cur.selectedTile === null || cur.isLoading || !cur.matchId) return;

    if (cur.mode === "solo") {
      // Single-player: REST call with inline resolution
      setState(s => ({ ...s, isLoading: true }));

      try {
        const res = await apiPost<any>("/api/seeker-tiles/move", {
          matchId: cur.matchId,
          tileIndex: cur.selectedTile,
        }, headers);

        if (res.ok && res.turnResult) {
          const move = res.turnResult.moves[0];
          setState(s => {
            const newGrid = [...s.grid];
            newGrid[move.tileIndex] = {
              revealed: true,
              revealedBy: null,
              type: move.tileType,
              value: Math.abs(move.pointsChange),
            };

            const newPoints = move.eliminated ? s.myPoints : s.myPoints + move.pointsChange;

            if (res.gameEnded) {
              return {
                ...s,
                grid: newGrid,
                myPoints: newPoints,
                turnNumber: res.turnResult.turnNumber,
                selectedTile: null,
                isLoading: false,
                lastMoveResult: move,
                gameEnded: true,
                endReason: res.endReason,
                finalScore: newPoints,
                view: "result",
              };
            }

            return {
              ...s,
              grid: newGrid,
              myPoints: newPoints,
              turnNumber: res.match.turnNumber,
              selectedTile: null,
              isLoading: false,
              lastMoveResult: move,
            };
          });
        } else {
          setState(s => ({ ...s, isLoading: false, error: res.reason ?? "Move failed" }));
        }
      } catch (e: any) {
        setState(s => ({ ...s, isLoading: false, error: e.message }));
      }
    } else {
      // Multiplayer: send via WebSocket
      setState(s => {
        if (s.selectedTile === null || s.moveSubmitted || !s.matchId) return s;
        wsRef.current?.send({ type: "ST_MOVE", matchId: s.matchId, tileIndex: s.selectedTile });
        return { ...s, moveSubmitted: true };
      });
    }
  }, []);

  return { state, navigate, startGame, joinQueue, leaveQueue, selectTile, confirmMove, playerId };
}
