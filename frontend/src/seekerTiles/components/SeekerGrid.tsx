import React from "react";

const TYPE_COLORS: Record<string, string> = {
  SAFE: "rgba(20,184,166,0.35)",
  BONUS: "rgba(139,92,246,0.40)",
  STEAL: "rgba(245,158,11,0.40)",
  ELIMINATION: "rgba(239,68,68,0.45)",
};

const TYPE_ICONS_SOLO: Record<string, string> = {
  SAFE: "+",
  BONUS: "\u2605",
  STEAL: "\uD83C\uDF40",
  ELIMINATION: "\u2620",
};

const TYPE_ICONS_MULTI: Record<string, string> = {
  SAFE: "+",
  BONUS: "\u2605",
  STEAL: "\u21C4",
  ELIMINATION: "\u2620",
};

const PLAYER_COLORS = ["#3b82f6", "#8b5cf6", "#f59e0b", "#ef4444"];

export function SeekerGrid({
  grid,
  selectedTile,
  onSelect,
  players,
}: {
  grid: Array<{ revealed: boolean; revealedBy: string | null; type?: string; value?: number }>;
  selectedTile: number | null;
  onSelect?: (index: number) => void;
  players?: Array<{ playerRef: string; color: number }>;
}) {
  const icons = players ? TYPE_ICONS_MULTI : TYPE_ICONS_SOLO;

  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(10, 1fr)",
      gap: 3,
      padding: 4,
      borderRadius: 14,
      background: "rgba(255,255,255,0.03)",
      border: "1px solid rgba(255,255,255,0.06)",
    }}>
      {grid.map((tile, i) => {
        const isSelected = selectedTile === i;
        const isRevealed = tile.revealed;

        // Find revealer color for multiplayer
        let revealerColor: string | null = null;
        if (isRevealed && tile.revealedBy && players) {
          const revealer = players.find(p => p.playerRef === tile.revealedBy);
          if (revealer) revealerColor = PLAYER_COLORS[revealer.color] ?? "#64748b";
        }

        return (
          <button
            key={i}
            onClick={() => !isRevealed && onSelect?.(i)}
            disabled={isRevealed || !onSelect}
            style={{
              aspectRatio: "1",
              borderRadius: 6,
              border: isSelected
                ? "2px solid #3b82f6"
                : isRevealed
                  ? "1px solid rgba(255,255,255,0.15)"
                  : "1px solid rgba(255,255,255,0.08)",
              background: isRevealed
                ? TYPE_COLORS[tile.type ?? "SAFE"] ?? "rgba(255,255,255,0.06)"
                : isSelected
                  ? "rgba(59,130,246,0.20)"
                  : "rgba(255,255,255,0.04)",
              color: "#F8FAFC",
              cursor: isRevealed || !onSelect ? "default" : "pointer",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 10,
              fontWeight: 800,
              padding: 0,
              transition: "all 0.15s",
              transform: isSelected ? "scale(1.1)" : "scale(1)",
              position: "relative",
            }}
          >
            {isRevealed ? (
              <>
                <div style={{ fontSize: 12 }}>{icons[tile.type ?? "SAFE"]}</div>
                {tile.type !== "ELIMINATION" && (
                  <div style={{ fontSize: 9, opacity: 0.8 }}>{tile.value}</div>
                )}
                {/* Revealer color dot (multiplayer) */}
                {revealerColor && (
                  <div style={{
                    position: "absolute",
                    top: 2,
                    right: 2,
                    width: 5,
                    height: 5,
                    borderRadius: "50%",
                    background: revealerColor,
                  }} />
                )}
              </>
            ) : (
              <div style={{ opacity: 0.2, fontSize: 8 }}>{i + 1}</div>
            )}
          </button>
        );
      })}
    </div>
  );
}
