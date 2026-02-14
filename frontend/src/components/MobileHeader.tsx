import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useSounds } from "../state/SoundProvider";
import { useHaptics } from "../state/HapticsProvider";
import { useCreditsBalance } from "../hooks/useCreditsBalance";
import { getPlayerHeaders } from "../state/player";

interface MobileHeaderProps {
  showBack?: boolean;
  backTo?: string;
  title?: string;
}

export function MobileHeader({ showBack = false, backTo = "/", title }: MobileHeaderProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { play } = useSounds();
  const h = useHaptics();
  const player = getPlayerHeaders();
  const { sessionsBalance, refresh, loading } = useCreditsBalance(player);

  const handleBack = () => {
    play("tap");
    h.selection();
    navigate(backTo);
  };

  const handleLogoClick = () => {
    play("tap");
    navigate("/");
  };

  const handleCreditsClick = () => {
    play("tap");
    h.selection();
    refresh();
  };

  // Determine title based on route if not provided
  const getTitle = () => {
    if (title) return title;
    const path = location.pathname;
    if (path === "/") return "Arcade";
    if (path === "/games") return "Games";
    if (path === "/store") return "Store";
    if (path === "/profile") return "Profile";
    if (path === "/leaderboard") return "Ranks";
    return "Kreation";
  };

  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 100,
        background: "linear-gradient(180deg, #0B1020 0%, rgba(11,16,32,0.95) 100%)",
        backdropFilter: "blur(10px)",
        borderBottom: "1px solid rgba(255,255,255,0.08)",
        padding: "12px 16px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
      }}
    >
      {/* Left: Back button or Logo */}
      <div style={{ width: 40, display: "flex", alignItems: "center" }}>
        {showBack ? (
          <button
            onClick={handleBack}
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.10)",
              color: "white",
              fontSize: 18,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 150ms ease",
            }}
            onMouseDown={(e) => {
              (e.currentTarget as HTMLButtonElement).style.transform = "scale(0.95)";
            }}
            onMouseUp={(e) => {
              (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)";
            }}
          >
            ←
          </button>
        ) : (
          <button
            onClick={handleLogoClick}
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: "linear-gradient(135deg, rgba(78,205,196,0.2), rgba(123,104,238,0.2))",
              border: "1px solid rgba(78,205,196,0.3)",
              color: "white",
              fontSize: 16,
              fontWeight: 800,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            K
          </button>
        )}
      </div>

      {/* Center: Title */}
      <div
        style={{
          flex: 1,
          textAlign: "center",
          fontSize: 17,
          fontWeight: 700,
          letterSpacing: 0.5,
          background: "linear-gradient(90deg, #4ECDC4 0%, #7B68EE 100%)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          backgroundClip: "text",
        }}
      >
        {getTitle()}
      </div>

      {/* Right: Credits */}
      <div style={{ width: 40, display: "flex", justifyContent: "flex-end" }}>
        <button
          onClick={handleCreditsClick}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
            padding: "6px 10px",
            borderRadius: 999,
            background: "rgba(59,130,246,0.15)",
            border: "1px solid rgba(59,130,246,0.30)",
            color: "white",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
            transition: "all 150ms ease",
            minWidth: 50,
            justifyContent: "center",
          }}
          onMouseDown={(e) => {
            (e.currentTarget as HTMLButtonElement).style.transform = "scale(0.95)";
          }}
          onMouseUp={(e) => {
            (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)";
          }}
        >
          <span>💎</span>
          <span>{loading ? "⋯" : (sessionsBalance ?? "—")}</span>
        </button>
      </div>
    </header>
  );
}
