import React from "react";
import { Lucky8Ball } from "../components/Lucky8Ball";

export function DrawResultScreen({ game }: { game: any }) {
  const result = game.state.lastResult;
  if (!result) {
    return (
      <div className="panel" style={{ textAlign: "center", padding: 24 }}>
        <div style={{ fontSize: 24, fontWeight: 1000 }}>No draw results yet</div>
        <div className="small" style={{ marginTop: 8, opacity: 0.6 }}>Wait for the next hourly draw</div>
      </div>
    );
  }

  const myWins = result.winners?.filter((w: any) => w.playerRef === game.playerId) ?? [];
  const totalWon = myWins.reduce((sum: number, w: any) => sum + w.prize, 0);

  return (
    <div style={{ textAlign: "center", padding: "24px 0" }}>
      <div style={{ fontSize: 32, fontWeight: 1000, marginBottom: 8 }}>Draw Results</div>

      {/* Winning numbers */}
      <div className="panel" style={{ marginTop: 12 }}>
        <div style={{ fontWeight: 900, fontSize: 13, textTransform: "uppercase", letterSpacing: 1, opacity: 0.6, marginBottom: 12 }}>Winning Numbers</div>
        <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
          {result.numbers?.map((n: number) => (
            <Lucky8Ball key={n} number={n} size={42} />
          ))}
        </div>
        {result.bonus && (
          <div style={{ marginTop: 12 }}>
            <div style={{ fontSize: 11, opacity: 0.5, marginBottom: 4 }}>BONUS</div>
            <Lucky8Ball number={result.bonus} size={42} isBonus />
          </div>
        )}
      </div>

      {/* Your results */}
      {totalWon > 0 ? (
        <div className="panel" style={{ marginTop: 12, background: "rgba(250,204,21,0.08)", border: "1px solid rgba(250,204,21,0.2)" }}>
          <div style={{ fontSize: 48, marginBottom: 4 }}>🎉</div>
          <div style={{ fontSize: 24, fontWeight: 1000, color: "#facc15" }}>You Won {totalWon} Credits!</div>
          {myWins.map((w: any, i: number) => (
            <div key={i} style={{ fontSize: 13, opacity: 0.7, marginTop: 4 }}>
              {w.matches}/8 matched{w.hasBonus ? " + Bonus!" : ""}
            </div>
          ))}
        </div>
      ) : (
        <div className="panel" style={{ marginTop: 12 }}>
          <div style={{ fontSize: 24, opacity: 0.6 }}>No wins this draw</div>
          <div className="small" style={{ marginTop: 6, opacity: 0.5 }}>Better luck next time!</div>
        </div>
      )}

      {/* Winners summary */}
      {result.winners?.length > 0 && (
        <div className="panel" style={{ marginTop: 12 }}>
          <div style={{ fontWeight: 900, fontSize: 13, textTransform: "uppercase", opacity: 0.6, marginBottom: 8 }}>
            {result.winners.length} Winner{result.winners.length !== 1 ? "s" : ""}
          </div>
        </div>
      )}

      <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
        <button onClick={() => game.navigate("home")} className="btn" style={{ flex: 1 }}>Home</button>
        <button onClick={() => game.navigate("builder")} className="btn btnPrimary" style={{ flex: 2 }}>Buy Next Ticket</button>
      </div>
    </div>
  );
}
