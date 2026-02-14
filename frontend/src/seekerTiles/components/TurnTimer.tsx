import React, { useState, useEffect } from "react";

export function TurnTimer({ deadlineMs }: { deadlineMs: number }) {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    const update = () => setRemaining(Math.max(0, deadlineMs - Date.now()));
    update();
    const iv = setInterval(update, 250);
    return () => clearInterval(iv);
  }, [deadlineMs]);

  const secs = Math.ceil(remaining / 1000);
  const isUrgent = secs <= 5;

  return (
    <div style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 6,
      padding: "6px 14px",
      borderRadius: 20,
      background: isUrgent ? "rgba(239,68,68,0.20)" : "rgba(255,255,255,0.06)",
      border: `1px solid ${isUrgent ? "rgba(239,68,68,0.3)" : "rgba(255,255,255,0.08)"}`,
      animation: isUrgent ? "pulse 0.5s ease-in-out infinite alternate" : "none",
    }}>
      <div style={{
        width: 8,
        height: 8,
        borderRadius: "50%",
        background: isUrgent ? "#ef4444" : "#22c55e",
      }} />
      <span style={{
        fontWeight: 1000,
        fontSize: 16,
        fontVariantNumeric: "tabular-nums",
        color: isUrgent ? "#ef4444" : "#F8FAFC",
      }}>
        {secs}s
      </span>
    </div>
  );
}
