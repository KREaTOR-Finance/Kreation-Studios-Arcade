import React from "react";

export function DrawCountdown({ timeRemainingMs }: { timeRemainingMs: number }) {
  const totalSecs = Math.max(0, Math.floor(timeRemainingMs / 1000));
  const hrs = Math.floor(totalSecs / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;
  const isUrgent = totalSecs <= 300; // 5 minutes

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div style={{
      fontSize: 42,
      fontWeight: 1000,
      fontVariantNumeric: "tabular-nums",
      letterSpacing: 2,
      color: isUrgent ? "#ef4444" : "#F8FAFC",
      animation: isUrgent ? "pulse 1s ease-in-out infinite alternate" : "none",
    }}>
      {pad(hrs)}:{pad(mins)}:{pad(secs)}
    </div>
  );
}
