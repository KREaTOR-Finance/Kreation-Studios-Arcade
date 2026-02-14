import React from "react";

const DECADE_BG = [
  "linear-gradient(135deg, #3b82f6, #2563eb)",  // 1-10
  "linear-gradient(135deg, #8b5cf6, #7c3aed)",  // 11-20
  "linear-gradient(135deg, #14b8a6, #0d9488)",  // 21-30
  "linear-gradient(135deg, #f59e0b, #d97706)",  // 31-40
  "linear-gradient(135deg, #ef4444, #dc2626)",  // 41-50
];

export function Lucky8Ball({
  number,
  size = 36,
  isBonus = false,
  isMatch = false,
  onClick,
}: {
  number: number;
  size?: number;
  isBonus?: boolean;
  isMatch?: boolean;
  onClick?: () => void;
}) {
  const decade = Math.floor((number - 1) / 10);
  const bg = isBonus
    ? "linear-gradient(135deg, #facc15, #eab308)"
    : isMatch
      ? "linear-gradient(135deg, #22c55e, #16a34a)"
      : DECADE_BG[decade];

  return (
    <div
      onClick={onClick}
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: bg,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        fontWeight: 1000,
        fontSize: size * 0.38,
        color: isBonus ? "#1a1a2e" : "#fff",
        cursor: onClick ? "pointer" : "default",
        boxShadow: isBonus
          ? "0 0 12px rgba(250,204,21,0.5)"
          : isMatch
            ? "0 0 10px rgba(34,197,94,0.5)"
            : "0 2px 6px rgba(0,0,0,0.3)",
        border: isBonus ? "2px solid rgba(250,204,21,0.6)" : "none",
        flexShrink: 0,
      }}
    >
      {number}
    </div>
  );
}
