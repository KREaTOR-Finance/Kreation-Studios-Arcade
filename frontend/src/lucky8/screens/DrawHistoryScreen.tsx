import React from "react";
import { Lucky8Ball } from "../components/Lucky8Ball";

export function DrawHistoryScreen({ game }: { game: any }) {
  const draws = game.state.recentDraws;

  return (
    <div>
      <div style={{ fontSize: 24, fontWeight: 1000, marginBottom: 16 }}>Draw History</div>

      {draws.length === 0 && (
        <div className="panel" style={{ textAlign: "center", padding: 24, opacity: 0.6 }}>
          No completed draws yet. Check back after the next hourly draw!
        </div>
      )}

      {draws.map((draw: any) => (
        <div key={draw.id} className="panel" style={{ marginBottom: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <div style={{ fontWeight: 900, fontSize: 14 }}>
              {new Date(draw.drawTimeMs).toLocaleString()}
            </div>
            <div style={{ fontWeight: 700, fontSize: 13, color: "#facc15" }}>
              Pool: {draw.prizePool}
            </div>
          </div>
          {draw.numbers && (
            <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
              {draw.numbers.map((n: number) => (
                <Lucky8Ball key={n} number={n} size={28} />
              ))}
              {draw.bonusNumber && (
                <>
                  <div style={{ width: 1, background: "rgba(255,255,255,0.15)", margin: "0 4px" }} />
                  <Lucky8Ball number={draw.bonusNumber} size={28} isBonus />
                </>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
