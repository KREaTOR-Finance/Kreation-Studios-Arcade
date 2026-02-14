import React from "react";

const DECADE_COLORS = [
  "rgba(59,130,246,0.30)",   // 1-10 blue
  "rgba(139,92,246,0.30)",   // 11-20 purple
  "rgba(20,184,166,0.30)",   // 21-30 teal
  "rgba(245,158,11,0.30)",   // 31-40 amber
  "rgba(239,68,68,0.30)",    // 41-50 red
];

export function NumberGrid({
  selectedNumbers,
  drawnNumbers,
  onSelect,
}: {
  selectedNumbers: number[];
  drawnNumbers?: number[];
  onSelect?: (n: number) => void;
}) {
  const drawnSet = new Set(drawnNumbers ?? []);
  const selectedSet = new Set(selectedNumbers);

  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(10, 1fr)",
      gap: 4,
      padding: 6,
      borderRadius: 14,
      background: "rgba(255,255,255,0.03)",
      border: "1px solid rgba(255,255,255,0.06)",
    }}>
      {Array.from({ length: 50 }, (_, i) => i + 1).map(n => {
        const isSelected = selectedSet.has(n);
        const isDrawn = drawnSet.has(n);
        const isMatch = isSelected && isDrawn;
        const decade = Math.floor((n - 1) / 10);

        return (
          <button
            key={n}
            onClick={() => onSelect?.(n)}
            style={{
              aspectRatio: "1",
              borderRadius: 8,
              border: isSelected
                ? "2px solid rgba(59,130,246,0.6)"
                : isMatch
                  ? "2px solid #22c55e"
                  : "1px solid rgba(255,255,255,0.08)",
              background: isMatch
                ? "rgba(34,197,94,0.30)"
                : isSelected
                  ? "rgba(59,130,246,0.25)"
                  : isDrawn
                    ? "rgba(255,255,255,0.08)"
                    : DECADE_COLORS[decade],
              color: "#F8FAFC",
              cursor: onSelect ? "pointer" : "default",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 13,
              fontWeight: 800,
              padding: 0,
              transition: "all 0.12s",
              transform: isSelected ? "scale(1.05)" : "scale(1)",
              boxShadow: isSelected ? "0 0 8px rgba(59,130,246,0.4)" : "none",
            }}
          >
            {n}
          </button>
        );
      })}
    </div>
  );
}
