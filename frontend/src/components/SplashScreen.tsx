import React, { useEffect, useState } from "react";
import { gamesCatalog } from "../content/gamesCatalog";

interface SplashScreenProps {
  onComplete: () => void;
  minDisplayMs?: number;
  mode?: "auto" | "action";
}

export function SplashScreen({
  onComplete,
  minDisplayMs = 2500,
  mode = "auto",
}: SplashScreenProps) {
  const [fadeOut, setFadeOut] = useState(false);
  const [contentVisible, setContentVisible] = useState(false);

  useEffect(() => {
    // Fade in content
    const contentTimer = setTimeout(() => setContentVisible(true), 100);

    if (mode === "auto") {
      // Auto-advance after delay
      const timer = setTimeout(() => {
        setFadeOut(true);
        setTimeout(onComplete, 300);
      }, minDisplayMs);

      return () => {
        clearTimeout(timer);
        clearTimeout(contentTimer);
      };
    }

    return () => clearTimeout(contentTimer);
  }, [onComplete, minDisplayMs, mode]);

  const handleEnter = () => {
    sessionStorage.setItem("ks_welcomed", "1");
    setFadeOut(true);
    setTimeout(onComplete, 300);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #0f0f23 0%, #1a1a3e 100%)",
        zIndex: 9999,
        opacity: fadeOut ? 0 : 1,
        transition: "opacity 300ms ease-out",
      }}
    >
      {/* Main Content */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          opacity: contentVisible ? 1 : 0,
          transform: contentVisible ? "translateY(0)" : "translateY(20px)",
          transition: "all 500ms var(--ease-out)",
        }}
      >
        {/* KREATION STUDIOS */}
        <div
          style={{
            fontSize: 42,
            fontFamily: "monospace",
            fontWeight: 900,
            letterSpacing: 4,
            background: "linear-gradient(90deg, #4ECDC4 0%, #7B68EE 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
            textShadow: "0 0 40px rgba(78, 205, 196, 0.3)",
            textAlign: "center",
            lineHeight: 1.1,
          }}
        >
          KREATION
          <br />
          STUDIOS
        </div>

        {/* GAMES Subtitle */}
        <div
          style={{
            marginTop: 8,
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: 8,
            color: "rgba(255,255,255,0.6)",
            textTransform: "uppercase",
          }}
        >
          GAMES
        </div>

        {/* Game Pills */}
        <div
          style={{
            marginTop: 32,
            display: "flex",
            gap: 12,
            flexWrap: "wrap",
            justifyContent: "center",
          }}
        >
          {gamesCatalog.map((game) => (
            <div
              key={game.key}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 16px",
                borderRadius: 999,
                background: "rgba(255,255,255,0.06)",
                border: `1px solid ${game.color}40`,
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              <span>{game.icon}</span>
              <span>{game.name}</span>
            </div>
          ))}
        </div>

        {/* Tagline */}
        <div
          style={{
            marginTop: 20,
            fontSize: 11,
            color: "rgba(255,255,255,0.5)",
            letterSpacing: 2,
            textTransform: "uppercase",
          }}
        >
          3 games. 1 credit system. Play now.
        </div>

        {/* CTA Button */}
        <button
          onClick={handleEnter}
          style={{
            marginTop: 40,
            padding: "16px 48px",
            borderRadius: 14,
            border: "1px solid rgba(255,255,255,0.10)",
            background: "linear-gradient(135deg, rgba(59,130,246,0.92), rgba(139,92,246,0.92))",
            boxShadow: "0 0 16px rgba(59,130,246,0.45)",
            color: "#F8FAFC",
            fontFamily: "var(--font-ui)",
            fontSize: 14,
            fontWeight: 700,
            letterSpacing: 2,
            textTransform: "uppercase",
            cursor: "pointer",
            animation: "pulseGlow 2s ease-in-out infinite",
            transition: "transform 150ms ease-out",
          }}
          onMouseDown={(e) => {
            (e.currentTarget as HTMLButtonElement).style.transform = "scale(0.96)";
          }}
          onMouseUp={(e) => {
            (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)";
          }}
        >
          ENTER ARCADE
        </button>

        {mode === "auto" && (
          <div
            style={{
              marginTop: 16,
              fontSize: 11,
              color: "rgba(255,255,255,0.3)",
            }}
          >
            Auto-advancing...
          </div>
        )}
      </div>

      {/* Pixel loading bar */}
      <div
        style={{
          position: "absolute",
          bottom: 60,
          width: 120,
          height: 8,
          background: "rgba(255,255,255,0.1)",
          borderRadius: 4,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            background: "linear-gradient(90deg, #4ECDC4, #7B68EE, #FF6B9D)",
            animation: "loading 1.5s ease-in-out infinite",
            transformOrigin: "left",
          }}
        />
      </div>

      {/* Decorative pixels */}
      <div style={{ position: "absolute", top: 60, left: 60 }}>
        <div style={{ width: 8, height: 8, background: "#4ECDC4", opacity: 0.6 }} />
      </div>
      <div style={{ position: "absolute", top: 100, right: 80 }}>
        <div style={{ width: 12, height: 12, background: "#7B68EE", opacity: 0.5 }} />
      </div>
      <div style={{ position: "absolute", bottom: 120, left: 100 }}>
        <div style={{ width: 10, height: 10, background: "#FF6B9D", opacity: 0.7 }} />
      </div>
      <div style={{ position: "absolute", bottom: 80, right: 60 }}>
        <div style={{ width: 8, height: 8, background: "#FFD700", opacity: 0.6 }} />
      </div>

      <style>{`
        @keyframes loading {
          0% { transform: scaleX(0); }
          50% { transform: scaleX(1); }
          100% { transform: scaleX(0); }
        }
      `}</style>
    </div>
  );
}
