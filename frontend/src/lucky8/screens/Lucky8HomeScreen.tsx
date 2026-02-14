import React from "react";
import { DrawCountdown } from "../components/DrawCountdown";

export function Lucky8HomeScreen({ game }: { game: any }) {
  const draw = game.state.currentDraw;

  return (
    <div>
      <div style={{ textAlign: "center", padding: "24px 0 12px" }}>
        <div style={{ fontSize: 32, fontWeight: 1000, letterSpacing: -1 }}>BuidL Lucky 8</div>
        <div className="small" style={{ marginTop: 6, opacity: 0.7 }}>
          Pick 8 numbers. Match the draw. Win the pool.
        </div>
      </div>

      {draw ? (
        <>
          <div className="panel" style={{ textAlign: "center", marginTop: 12 }}>
            <div style={{ fontWeight: 900, fontSize: 13, textTransform: "uppercase", letterSpacing: 1, opacity: 0.6, marginBottom: 8 }}>Next Draw</div>
            <DrawCountdown timeRemainingMs={draw.timeRemainingMs} />
            <div style={{ marginTop: 16, display: "flex", justifyContent: "center", gap: 24 }}>
              <div>
                <div style={{ fontWeight: 1000, fontSize: 24, color: "#facc15" }}>{draw.prizePool}</div>
                <div style={{ fontSize: 11, opacity: 0.5, textTransform: "uppercase" }}>Prize Pool</div>
              </div>
              <div>
                <div style={{ fontWeight: 1000, fontSize: 24 }}>{draw.ticketCount}</div>
                <div style={{ fontSize: 11, opacity: 0.5, textTransform: "uppercase" }}>Tickets</div>
              </div>
            </div>
          </div>

          <button
            onClick={() => game.navigate("builder")}
            className="btn btnPrimary"
            style={{ width: "100%", marginTop: 14, fontSize: 16, padding: "14px 32px" }}
          >
            Build a Ticket (10 Credits)
          </button>
        </>
      ) : (
        <div className="panel" style={{ textAlign: "center", padding: 24, opacity: 0.6 }}>
          Loading draw information...
        </div>
      )}

      <div className="panel" style={{ marginTop: 12 }}>
        <div style={{ fontWeight: 900, fontSize: 13, textTransform: "uppercase", letterSpacing: 1, opacity: 0.6, marginBottom: 10 }}>How It Works</div>
        <div style={{ fontSize: 13, lineHeight: 1.6, opacity: 0.8 }}>
          <div>1. Pick 8 unique numbers from 1-50</div>
          <div>2. Each ticket costs 10 credits</div>
          <div>3. Max 5 tickets per draw</div>
          <div>4. Draws happen every hour on the hour</div>
          <div>5. Match 6+ numbers to win from the prize pool</div>
          <div>6. Bonus number doubles your prize (except jackpot)</div>
        </div>
      </div>

      <div className="panel" style={{ marginTop: 12 }}>
        <div style={{ fontWeight: 900, fontSize: 13, textTransform: "uppercase", letterSpacing: 1, opacity: 0.6, marginBottom: 8 }}>Payout Tiers</div>
        <div style={{ fontSize: 13, opacity: 0.8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "4px 0" }}>
            <span>8/8 Jackpot</span><span style={{ fontWeight: 900, color: "#facc15" }}>70% of pool</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "4px 0" }}>
            <span>7/8 Match</span><span style={{ fontWeight: 900 }}>20% of pool</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "4px 0" }}>
            <span>6/8 Match</span><span style={{ fontWeight: 900 }}>10% of pool</span>
          </div>
        </div>
      </div>
    </div>
  );
}
