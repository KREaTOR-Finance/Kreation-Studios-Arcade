import React, { useEffect, useState } from "react";
import { apiGet } from "../../network/httpClient";

export function LobbyScreen({ game }: { game: any }) {
  const [queueInfo, setQueueInfo] = useState<{ queueSize: number; activeMatches: number } | null>(null);

  useEffect(() => {
    apiGet<any>("/api/seeker-tiles/queue-status", { playerRef: "tg:demo" })
      .then(r => {
        if (r.ok) setQueueInfo({ queueSize: r.queueSize ?? 0, activeMatches: r.activeMatches ?? 0 });
      })
      .catch(() => {});
  }, []);

  return (
    <div>
      <div style={{ textAlign: "center", padding: "24px 0 12px" }}>
        <div style={{ fontSize: 32, fontWeight: 1000, letterSpacing: -1 }}>Seeker Tiles</div>
        <div className="small" style={{ marginTop: 6, opacity: 0.7 }}>
          Hunt tiles, dodge elimination — solo or against other players.
        </div>
      </div>

      {game.state.highScore > 0 && (
        <div className="panel" style={{ textAlign: "center", marginTop: 12, padding: "12px 16px" }}>
          <div style={{ fontSize: 11, opacity: 0.5, textTransform: "uppercase", letterSpacing: 1 }}>Your High Score</div>
          <div style={{ fontSize: 28, fontWeight: 1000, marginTop: 2 }}>{game.state.highScore}</div>
        </div>
      )}

      {/* Mode selection */}
      <div className="panel" style={{ marginTop: 16 }}>
        <div style={{ display: "flex", gap: 10 }}>
          <button
            onClick={game.startGame}
            disabled={game.state.isLoading}
            className="btn btnPrimary"
            style={{
              flex: 1, fontSize: 15, padding: "14px 12px",
              opacity: game.state.isLoading ? 0.6 : 1,
            }}
          >
            {game.state.isLoading ? "Starting..." : "Solo Game"}
          </button>
          <button
            onClick={game.joinQueue}
            disabled={game.state.isLoading}
            className="btn"
            style={{
              flex: 1, fontSize: 15, padding: "14px 12px",
              background: "rgba(139,92,246,0.15)",
              border: "1px solid rgba(139,92,246,0.3)",
              opacity: game.state.isLoading ? 0.6 : 1,
            }}
          >
            Find Match
          </button>
        </div>
        <div className="small" style={{ textAlign: "center", marginTop: 8, opacity: 0.4 }}>
          Each game costs 1 credit
        </div>

        {game.state.error && (
          <div style={{ color: "#ef4444", fontSize: 13, marginTop: 10, textAlign: "center" }}>{game.state.error}</div>
        )}
      </div>

      {/* Queue status */}
      {queueInfo && (queueInfo.queueSize > 0 || queueInfo.activeMatches > 0) && (
        <div className="panel" style={{ marginTop: 10, padding: "10px 16px", textAlign: "center" }}>
          <div className="small" style={{ opacity: 0.5 }}>
            {queueInfo.queueSize > 0 && <span>{queueInfo.queueSize} player{queueInfo.queueSize !== 1 ? "s" : ""} in queue</span>}
            {queueInfo.queueSize > 0 && queueInfo.activeMatches > 0 && <span> · </span>}
            {queueInfo.activeMatches > 0 && <span>{queueInfo.activeMatches} active match{queueInfo.activeMatches !== 1 ? "es" : ""}</span>}
          </div>
        </div>
      )}

      <div className="panel" style={{ marginTop: 12 }}>
        <div style={{ fontWeight: 900, fontSize: 13, textTransform: "uppercase", letterSpacing: 1, opacity: 0.6, marginBottom: 10 }}>How to Play</div>
        <div style={{ fontSize: 13, lineHeight: 1.6, opacity: 0.8 }}>
          <div style={{ fontWeight: 800, marginBottom: 4 }}>🎮 Solo Mode</div>
          <div>Pick one tile per turn. Safe tiles earn pts, Bonus tiles earn big pts, Lucky Find tiles give extra pts. Hit an Elimination tile and it's game over! Survive 20 turns for the best score.</div>
          <div style={{ fontWeight: 800, marginTop: 10, marginBottom: 4 }}>⚔️ Multiplayer</div>
          <div>2-4 players reveal tiles simultaneously. Steal tiles take points from opponents. Last player standing — or highest score after 20 turns — wins!</div>
        </div>
      </div>
    </div>
  );
}
