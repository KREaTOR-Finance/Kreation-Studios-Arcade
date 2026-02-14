import React, { useState, useEffect } from "react";

export function QueueScreen({ game }: { game: any }) {
  const [dots, setDots] = useState("");

  useEffect(() => {
    const iv = setInterval(() => setDots(d => d.length >= 3 ? "" : d + "."), 600);
    return () => clearInterval(iv);
  }, []);

  return (
    <div style={{ textAlign: "center", padding: "48px 0" }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>🎯</div>
      <div style={{ fontSize: 24, fontWeight: 1000 }}>Finding Match{dots}</div>
      <div className="small" style={{ marginTop: 10, opacity: 0.6 }}>
        {game.state.queueSize}/4 players in queue
      </div>
      <div className="small" style={{ marginTop: 4, opacity: 0.5 }}>
        Match starts with 2+ players after 30 seconds
      </div>

      <div style={{ marginTop: 32, display: "flex", justifyContent: "center", gap: 12 }}>
        {[0, 1, 2, 3].map(i => (
          <div
            key={i}
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: i < game.state.queueSize
                ? ["#3b82f6", "#8b5cf6", "#f59e0b", "#ef4444"][i]
                : "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.12)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 18,
              transition: "background 0.3s",
            }}
          >
            {i < game.state.queueSize ? "P" + (i + 1) : ""}
          </div>
        ))}
      </div>

      <button
        onClick={game.leaveQueue}
        className="btn"
        style={{ marginTop: 32 }}
      >
        Cancel (Refund Credit)
      </button>
    </div>
  );
}
