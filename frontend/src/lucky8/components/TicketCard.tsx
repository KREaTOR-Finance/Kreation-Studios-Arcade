import React from "react";
import { Lucky8Ball } from "./Lucky8Ball";

export function TicketCard({ ticket }: { ticket: any }) {
  const hasResult = ticket.matches !== null && ticket.matches !== undefined;
  const isWinner = hasResult && ticket.prizeWon > 0;

  let statusLabel = "ACTIVE";
  let statusColor = "#3b82f6";
  if (hasResult) {
    if (isWinner) {
      statusLabel = `WON ${ticket.prizeWon}`;
      statusColor = "#facc15";
    } else {
      statusLabel = "NO WIN";
      statusColor = "rgba(255,255,255,0.3)";
    }
  }

  return (
    <div className="panel" style={{
      marginBottom: 8,
      border: isWinner ? "1px solid rgba(250,204,21,0.3)" : undefined,
      background: isWinner ? "rgba(250,204,21,0.05)" : undefined,
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <div style={{ fontSize: 11, opacity: 0.5 }}>
          {new Date(ticket.createdAtMs).toLocaleString()}
        </div>
        <div style={{
          fontSize: 11,
          fontWeight: 900,
          padding: "2px 8px",
          borderRadius: 6,
          background: `${statusColor}22`,
          color: statusColor,
          textTransform: "uppercase",
        }}>
          {statusLabel}
        </div>
      </div>

      <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
        {ticket.numbers.map((n: number) => (
          <Lucky8Ball key={n} number={n} size={30} />
        ))}
      </div>

      {hasResult && (
        <div style={{ marginTop: 8, fontSize: 12, opacity: 0.6 }}>
          {ticket.matches}/8 matched
          {ticket.hasBonus ? " + Bonus" : ""}
        </div>
      )}
    </div>
  );
}
