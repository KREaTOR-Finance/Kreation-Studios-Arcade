import React, { useEffect, useState } from "react";
import { apiGet } from "../../network/httpClient";

export function HistoryScreen({ game }: { game: any }) {
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    apiGet<any>("/api/seeker-tiles/history", { playerRef: "tg:demo" })
      .then(r => setHistory(r.history ?? []))
      .catch(() => {});
  }, []);

  return (
    <div>
      <div style={{ fontSize: 24, fontWeight: 1000, marginBottom: 16 }}>Game History</div>

      {history.length === 0 && (
        <div className="panel" style={{ textAlign: "center", padding: 24, opacity: 0.6 }}>
          No games played yet. Start a game to get going!
        </div>
      )}

      {history.map((m: any) => {
        const isMulti = (m.playerCount ?? 1) > 1;
        const won = m.winnerId === m.playerRef;

        return (
          <div key={m.id} className="panel" style={{ marginBottom: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontWeight: 900, fontSize: 14 }}>
                  {isMulti
                    ? (won ? "Won" : "Lost")
                    : (m.winnerId ? "Survived" : "Eliminated")}
                </div>
                <div className="small" style={{ opacity: 0.5, marginTop: 2 }}>
                  {isMulti ? "Multiplayer" : "Solo"} · Turn {m.turnNumber} / 20
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                {m.finalScore != null && (
                  <div style={{ fontWeight: 1000, fontSize: 16 }}>{m.finalScore}</div>
                )}
                <div className="small" style={{ opacity: 0.5 }}>
                  {new Date(m.createdAtMs).toLocaleDateString()}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
