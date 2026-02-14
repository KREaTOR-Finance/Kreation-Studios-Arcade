import React from "react";

const COLORS = ["#3b82f6", "#8b5cf6", "#f59e0b", "#ef4444"];

export function ResultScreen({ game }: { game: any }) {
  const { state, playerId } = game;
  const isSolo = state.mode === "solo";

  // ---- SOLO result ----
  if (isSolo) {
    const wasEliminated = state.endReason === "ELIMINATED";
    const survived = state.endReason === "MAX_TURNS" || state.endReason === "ALL_REVEALED";
    const isNewHighScore = state.finalScore > state.highScore;

    return (
      <div style={{ textAlign: "center", padding: "24px 0" }}>
        <div style={{ fontSize: 48, marginBottom: 8 }}>{survived ? "🎉" : "💀"}</div>
        <div style={{ fontSize: 28, fontWeight: 1000 }}>
          {survived ? "Congratulations!" : "Game Over"}
        </div>
        <div className="small" style={{ marginTop: 6, opacity: 0.6 }}>
          {wasEliminated
            ? "Hit an elimination tile!"
            : state.endReason === "MAX_TURNS"
              ? "Survived all 20 turns!"
              : "All tiles revealed!"}
        </div>

        <div className="panel" style={{ marginTop: 20 }}>
          <div style={{ fontSize: 13, opacity: 0.6, textTransform: "uppercase", letterSpacing: 1 }}>Final Score</div>
          <div style={{ fontSize: 40, fontWeight: 1000, marginTop: 4 }}>{state.finalScore}</div>
          <div style={{ fontSize: 13, opacity: 0.5, marginTop: 4 }}>
            Survived {state.turnNumber} turn{state.turnNumber !== 1 ? "s" : ""}
          </div>
          {isNewHighScore && (
            <div style={{ color: "#facc15", fontWeight: 900, marginTop: 8, fontSize: 15 }}>
              ⭐ NEW HIGH SCORE!
            </div>
          )}
        </div>

        <button
          onClick={() => game.navigate("lobby")}
          className="btn btnPrimary"
          style={{ marginTop: 20, padding: "14px 32px", width: "100%" }}
        >
          Play Again
        </button>
      </div>
    );
  }

  // ---- MULTI result ----
  const result = state.result;
  if (!result) return null;

  const iWon = result.winner === playerId;
  const isDraw = !result.winner;

  const sorted = [...(result.scores ?? [])].sort((a: any, b: any) => b.points - a.points);

  return (
    <div style={{ textAlign: "center", padding: "24px 0" }}>
      <div style={{ fontSize: 48, marginBottom: 8 }}>
        {isDraw ? "🤝" : iWon ? "🏆" : "💀"}
      </div>
      <div style={{ fontSize: 28, fontWeight: 1000 }}>
        {isDraw ? "Draw!" : iWon ? "Victory!" : "Defeated"}
      </div>
      <div className="small" style={{ marginTop: 6, opacity: 0.6 }}>
        {result.reason === "LAST_STANDING"
          ? iWon ? "Last player standing!" : "You were eliminated."
          : result.reason === "MAX_TURNS"
            ? "Match ended after 20 turns."
            : "Match over."}
      </div>

      {/* Scores table */}
      <div className="panel" style={{ marginTop: 20, textAlign: "left" }}>
        <div style={{ fontSize: 11, opacity: 0.5, textTransform: "uppercase", letterSpacing: 1, marginBottom: 10, textAlign: "center" }}>
          Final Standings
        </div>
        {sorted.map((p: any, i: number) => {
          const isMe = p.playerRef === playerId;
          const isElim = p.status === "ELIMINATED";
          return (
            <div
              key={p.playerRef}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "8px 12px",
                borderRadius: 10,
                marginBottom: 4,
                background: isMe ? "rgba(59,130,246,0.12)" : "transparent",
                border: isMe ? "1px solid rgba(59,130,246,0.2)" : "1px solid transparent",
                opacity: isElim ? 0.5 : 1,
              }}
            >
              <div style={{
                fontWeight: 1000, fontSize: 16, width: 24, textAlign: "center",
                color: i === 0 ? "#facc15" : i === 1 ? "#94a3b8" : "#78716c",
              }}>
                {i + 1}
              </div>
              <div style={{
                width: 16, height: 16, borderRadius: 5,
                background: COLORS[p.color ?? i] ?? "#64748b",
              }} />
              <div style={{ flex: 1, fontWeight: 800, fontSize: 14 }}>
                {isMe ? "You" : p.playerRef.split(":").pop()}
              </div>
              <div style={{ fontWeight: 1000, fontSize: 18 }}>{p.points}</div>
              {isElim && (
                <div style={{ fontSize: 10, opacity: 0.6, textTransform: "uppercase" }}>Eliminated</div>
              )}
            </div>
          );
        })}
      </div>

      <button
        onClick={() => game.navigate("lobby")}
        className="btn btnPrimary"
        style={{ marginTop: 20, padding: "14px 32px", width: "100%" }}
      >
        Back to Lobby
      </button>
    </div>
  );
}
