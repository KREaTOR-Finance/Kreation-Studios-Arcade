import React, { useEffect, useState, useCallback } from "react";
import { Card } from "./Card";
import { Badge } from "./Badge";
import { interstitialSlides } from "../content/gamesCatalog";

interface InterstitialScreenProps {
  onComplete: () => void;
  slide?: typeof interstitialSlides[0] | null;
  duration?: number;
}

export function InterstitialScreen({
  onComplete,
  slide,
  duration = 1800,
}: InterstitialScreenProps) {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Fade in
    const fadeInTimer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(fadeInTimer);
  }, []);

  useEffect(() => {
    // Auto-advance after duration
    const completeTimer = setTimeout(() => {
      handleSkip();
    }, duration);

    return () => clearTimeout(completeTimer);
  }, [duration, onComplete]);

  useEffect(() => {
    // Animate progress bar
    const startTime = Date.now();
    const updateProgress = () => {
      const elapsed = Date.now() - startTime;
      const newProgress = Math.min((elapsed / duration) * 100, 100);
      setProgress(newProgress);
      if (newProgress < 100) {
        requestAnimationFrame(updateProgress);
      }
    };
    const animationId = requestAnimationFrame(updateProgress);
    return () => cancelAnimationFrame(animationId);
  }, [duration]);

  const handleSkip = useCallback(() => {
    setVisible(false);
    setTimeout(onComplete, 200);
  }, [onComplete]);

  if (!slide) return null;

  const getTone = () => {
    switch (slide.type) {
      case "tip": return "teal";
      case "promo": return "purple";
      case "stat": return "blue";
      case "didyouknow": return "win";
      default: return "blue";
    }
  };

  const getTypeLabel = () => {
    switch (slide.type) {
      case "tip": return "💡 Tip";
      case "promo": return "🎮 Promo";
      case "stat": return "📊 Stat";
      case "didyouknow": return "🤔 Did You Know?";
      default: return "✨";
    }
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
        background:
          "radial-gradient(900px 600px at 20% 10%, rgba(59,130,246,0.22), rgba(11,16,32,0) 60%)," +
          "radial-gradient(900px 600px at 80% 20%, rgba(139,92,246,0.20), rgba(11,16,32,0) 55%)," +
          "radial-gradient(900px 700px at 50% 110%, rgba(34,211,238,0.10), rgba(11,16,32,0) 55%)," +
          "linear-gradient(180deg, #0B1020, #070A14)",
        zIndex: 100,
        opacity: visible ? 1 : 0,
        transition: "opacity 200ms ease-out",
        padding: 20,
      }}
    >
      <Card
        style={{
          maxWidth: 360,
          width: "100%",
          textAlign: "center",
          animation: visible ? "fadeInUp 400ms ease-out" : "none",
        }}
      >
        {/* Type Badge */}
        <div style={{ marginBottom: 16 }}>
          <Badge text={getTypeLabel()} tone={getTone() as any} />
        </div>

        {/* Icon */}
        {slide.icon && (
          <div
            style={{
              fontSize: 48,
              marginBottom: 16,
              lineHeight: 1,
            }}
          >
            {slide.icon}
          </div>
        )}

        {/* Text */}
        <p
          style={{
            margin: 0,
            fontSize: 16,
            lineHeight: 1.5,
            opacity: 0.95,
            marginBottom: slide.type === "promo" ? 16 : 0,
          }}
        >
          {slide.text}
        </p>

        {/* Promo CTA */}
        {slide.type === "promo" && (
          <div
            style={{
              fontSize: 14,
              fontWeight: 700,
              color: "#8B5CF6",
              letterSpacing: 1,
            }}
          >
            Try it!
          </div>
        )}
      </Card>

      {/* Progress Bar */}
      <div
        style={{
          position: "absolute",
          bottom: 100,
          left: "50%",
          transform: "translateX(-50%)",
          width: 200,
          height: 4,
          background: "rgba(255,255,255,0.1)",
          borderRadius: 2,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            background: "linear-gradient(90deg, #4ECDC4, #7B68EE)",
            borderRadius: 2,
            transformOrigin: "left",
            transform: `scaleX(${progress / 100})`,
            transition: "transform 50ms linear",
          }}
        />
      </div>

      {/* Skip Button */}
      <button
        onClick={handleSkip}
        style={{
          position: "absolute",
          bottom: 60,
          left: "50%",
          transform: "translateX(-50%)",
          background: "transparent",
          border: "none",
          color: "rgba(255,255,255,0.5)",
          fontSize: 13,
          cursor: "pointer",
          padding: "8px 16px",
          transition: "color 150ms ease",
        }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.9)";
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.5)";
        }}
      >
        Skip →
      </button>

      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}
