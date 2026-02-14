import React from "react";
import { TicketCard } from "../components/TicketCard";

export function MyTicketsScreen({ game }: { game: any }) {
  const tickets = game.state.myTickets;

  return (
    <div>
      <div style={{ fontSize: 24, fontWeight: 1000, marginBottom: 16 }}>My Tickets</div>

      {tickets.length === 0 && (
        <div className="panel" style={{ textAlign: "center", padding: 24 }}>
          <div style={{ opacity: 0.6, marginBottom: 12 }}>No tickets yet</div>
          <button onClick={() => game.navigate("builder")} className="btn btnPrimary">
            Build a Ticket
          </button>
        </div>
      )}

      {tickets.map((ticket: any) => (
        <TicketCard key={ticket.id} ticket={ticket} />
      ))}
    </div>
  );
}
