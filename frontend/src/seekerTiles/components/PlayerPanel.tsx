import React from "react";

const COLORS = ["#3b82f6", "#8b5cf6", "#f59e0b", "#ef4444"];

export function PlayerPanel({
  players,
  currentPlayerId,
}: {
  players: Array<{ playerRef: string; points: number; status: string; color: number }>;
  currentPlayerId: string;
}) {
  return (
    <div style={{
      display: "flex",
      gap: 6,
      marginBottom: 10,
    }}>
      {players.map((p, i) => {
        const isMe = p.playerRef === currentPlayerId;
        const isEliminated = p.status === "ELIMINATED";

        return (
          <div
            key={p.playerRef}
            style={{
              flex: 1,
              padding: "8px 6px",
              borderRadius: 12,
              background: isMe
                ? "rgba(59,130,246,0.15)"
                : "rgba(255,255,255,0.04)",
              border: `1px solid ${isMe ? "rgba(59,130,246,0.3)" : "rgba(255,255,255,0.08)"}`,
              textAlign: "center",
              opacity: isEliminated ? 0.4 : 1,
              transition: "opacity 0.3s",
            }}
          >
            <div style={{
              width: 20,
              height: 20,
              borderRadius: 6,
              background: COLORS[p.color],
              margin: "0 auto 4px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 10,
              fontWeight: 900,
            }}>
              {isEliminated ? "X" : "P" + (i + 1)}
            </div>
            <div style={{ fontWeight: 1000, fontSize: 16 }}>{p.points}</div>
            <div style={{ fontSize: 9, opacity: 0.5, textTransform: "uppercase" }}>
              {isMe ? "You" : `P${i + 1}`}
            </div>
          </div>
        );
      })}
    </div>
  );
}
