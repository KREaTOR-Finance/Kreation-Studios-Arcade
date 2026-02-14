import React from "react";
import { SeekerGrid } from "../components/SeekerGrid";
import { PlayerPanel } from "../components/PlayerPanel";
import { TurnTimer } from "../components/TurnTimer";

const MOVE_LABELS: Record<string, (pts: number) => string> = {
  SAFE: (pts) => `+${pts} pts`,
  BONUS: (pts) => `BONUS! +${pts} pts`,
  STEAL: (pts) => `Lucky Find! +${pts} pts`,
  ELIMINATION: () => "ELIMINATED!",
};

export function GameScreen({ game }: { game: any }) {
  const { state, selectTile, confirmMove, playerId } = game;
  const isSolo = state.mode === "solo";
  const isMulti = state.mode === "multi";

  const myPlayer = state.players.find((p: any) => p.playerRef === playerId);
  const amEliminated = myPlayer?.status === "ELIMINATED";

  return (
    <div>
      {/* --- SOLO: Score + Turn bar --- */}
      {isSolo && (
        <div className="panel" style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          padding: "10px 16px", marginBottom: 10,
        }}>
          <div>
            <div style={{ fontSize: 11, opacity: 0.5, textTransform: "uppercase", letterSpacing: 1 }}>Score</div>
            <div style={{ fontWeight: 1000, fontSize: 22 }}>{state.myPoints}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 11, opacity: 0.5, textTransform: "uppercase", letterSpacing: 1 }}>Turn</div>
            <div style={{ fontWeight: 1000, fontSize: 22 }}>
              {state.turnNumber}<span style={{ opacity: 0.4, fontSize: 14 }}>/{state.maxTurns}</span>
            </div>
          </div>
        </div>
      )}

      {/* --- SOLO: Last move feedback --- */}
      {isSolo && state.lastMoveResult && !state.gameEnded && (
        <div className="panel" style={{
          textAlign: "center", padding: "8px 16px", marginBottom: 10,
          background: state.lastMoveResult.tileType === "ELIMINATION"
            ? "rgba(239,68,68,0.15)"
            : state.lastMoveResult.tileType === "BONUS"
              ? "rgba(139,92,246,0.15)"
              : state.lastMoveResult.tileType === "STEAL"
                ? "rgba(245,158,11,0.15)"
                : "rgba(20,184,166,0.15)",
        }}>
          <span style={{ fontWeight: 900, fontSize: 14 }}>
            {MOVE_LABELS[state.lastMoveResult.tileType]?.(state.lastMoveResult.pointsChange) ?? ""}
          </span>
        </div>
      )}

      {/* --- MULTI: Turn header + Timer --- */}
      {isMulti && (
        <div className="panel" style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          padding: "10px 16px", marginBottom: 10,
        }}>
          <div>
            <div style={{ fontSize: 11, opacity: 0.5, textTransform: "uppercase", letterSpacing: 1 }}>Turn</div>
            <div style={{ fontWeight: 1000, fontSize: 22 }}>
              {state.turnNumber}<span style={{ opacity: 0.4, fontSize: 14 }}>/{state.maxTurns}</span>
            </div>
          </div>
          <TurnTimer deadlineMs={state.turnDeadlineMs} />
        </div>
      )}

      {/* --- MULTI: Player Panel --- */}
      {isMulti && state.players.length > 0 && (
        <PlayerPanel players={state.players} currentPlayerId={playerId} />
      )}

      {/* Grid */}
      <SeekerGrid
        grid={state.grid}
        selectedTile={state.selectedTile}
        onSelect={!state.isLoading && !amEliminated ? selectTile : undefined}
        players={isMulti ? state.players : undefined}
      />

      {/* --- SOLO: Confirm button --- */}
      {isSolo && (
        <div style={{ marginTop: 12, display: "flex", justifyContent: "center" }}>
          <button
            onClick={confirmMove}
            disabled={state.selectedTile === null || state.isLoading}
            className="btn btnPrimary"
            style={{
              padding: "12px 32px",
              fontSize: 15,
              opacity: state.selectedTile === null ? 0.4 : 1,
              width: "100%",
            }}
          >
            {state.isLoading
              ? "Revealing..."
              : state.selectedTile !== null
                ? `Reveal Tile #${state.selectedTile + 1}`
                : "Select a Tile"}
          </button>
        </div>
      )}

      {/* --- MULTI: Confirm / Waiting / Eliminated --- */}
      {isMulti && !amEliminated && (
        <div style={{ marginTop: 12, display: "flex", justifyContent: "center" }}>
          {state.moveSubmitted ? (
            <div className="panel" style={{ textAlign: "center", padding: "12px 20px", width: "100%", opacity: 0.6 }}>
              Waiting for other players...
            </div>
          ) : (
            <button
              onClick={confirmMove}
              disabled={state.selectedTile === null}
              className="btn btnPrimary"
              style={{
                padding: "12px 32px",
                fontSize: 15,
                opacity: state.selectedTile === null ? 0.4 : 1,
                width: "100%",
              }}
            >
              {state.selectedTile !== null
                ? `Reveal Tile #${state.selectedTile + 1}`
                : "Select a Tile"}
            </button>
          )}
        </div>
      )}

      {/* --- MULTI: Eliminated spectator message --- */}
      {isMulti && amEliminated && (
        <div className="panel" style={{ textAlign: "center", padding: "14px 20px", marginTop: 12 }}>
          <div style={{ fontSize: 20, marginBottom: 4 }}>💀</div>
          <div style={{ fontWeight: 900, fontSize: 14 }}>You've been eliminated</div>
          <div className="small" style={{ opacity: 0.5, marginTop: 4 }}>Spectating until match ends...</div>
        </div>
      )}
    </div>
  );
}
