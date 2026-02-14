import React from "react";
import { NumberGrid } from "../components/NumberGrid";
import { Lucky8Ball } from "../components/Lucky8Ball";

export function TicketBuilderScreen({ game }: { game: any }) {
  const { selectedNumbers } = game.state;
  const canBuy = selectedNumbers.length === 8;

  return (
    <div>
      <div style={{ fontSize: 24, fontWeight: 1000, marginBottom: 4 }}>Build Your Ticket</div>
      <div className="small" style={{ opacity: 0.6, marginBottom: 14 }}>
        Select 8 numbers from 1-50
      </div>

      {/* Selected numbers display */}
      <div style={{
        display: "flex",
        gap: 6,
        marginBottom: 14,
        minHeight: 42,
        flexWrap: "wrap",
        justifyContent: "center",
      }}>
        {selectedNumbers.length > 0 ? (
          selectedNumbers.map((n: number) => (
            <Lucky8Ball key={n} number={n} size={36} onClick={() => game.selectNumber(n)} />
          ))
        ) : (
          <div style={{ opacity: 0.3, fontSize: 13, padding: 10 }}>No numbers selected yet</div>
        )}
      </div>

      <div style={{
        textAlign: "center",
        fontSize: 13,
        fontWeight: 700,
        marginBottom: 10,
        opacity: 0.6,
      }}>
        {selectedNumbers.length}/8 selected
      </div>

      <NumberGrid
        selectedNumbers={selectedNumbers}
        onSelect={game.selectNumber}
      />

      <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
        <button
          onClick={game.quickPick}
          className="btn"
          style={{ flex: 1 }}
        >
          Quick Pick
        </button>
        <button
          onClick={game.purchaseTicket}
          disabled={!canBuy || game.state.loading}
          className="btn btnPrimary"
          style={{ flex: 2, opacity: canBuy ? 1 : 0.4 }}
        >
          {game.state.loading ? "Buying..." : "Buy Ticket (10 Credits)"}
        </button>
      </div>

      {game.state.error && (
        <div style={{ color: "#ef4444", fontSize: 13, marginTop: 10, textAlign: "center" }}>
          {game.state.error}
        </div>
      )}
    </div>
  );
}
