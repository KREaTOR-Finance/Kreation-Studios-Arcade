import React from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { Badge } from "../components/Badge";
import { ListRow } from "../components/ListRow";
import { Avatar } from "../components/Avatar";
import { MobileHeader } from "../components/MobileHeader";
import { UnifiedNavBar, type NavItem } from "../components/UnifiedNavBar";
import { gamesCatalog } from "../content/gamesCatalog";
import { useSounds } from "../state/SoundProvider";
import { useInterstitial } from "../hooks/useInterstitial";
import { InterstitialScreen } from "../components/InterstitialScreen";

// Simplified 3-item navigation
const navItems: NavItem[] = [
  { key: "play", label: "Play", icon: "🎮" },
  { key: "store", label: "Store", icon: "🛒" },
  { key: "profile", label: "Profile", icon: "👤" },
];

// Mock leaderboard data
const leaderboardPreview = [
  { name: "NEONWOLF", points: 24550, streak: 18 },
  { name: "ARCADIA", points: 22110, streak: 14 },
  { name: "BYTEKING", points: 19840, streak: 12 },
];

export function ArcadeHomeScreen() {
  const navigate = useNavigate();
  const { play } = useSounds();
  const { showInterstitial, navigateWithTransition, interstitialProps } = useInterstitial();

  const handleNav = (key: string) => {
    play("tap");
    switch (key) {
      case "play":
        // Already on play (home)
        window.scrollTo({ top: 0, behavior: "smooth" });
        break;
      case "store":
        navigate("/store");
        break;
      case "profile":
        navigate("/profile");
        break;
    }
  };

  const handlePlayGame = (gameKey: string, playPath: string) => {
    play("tap");
    navigateWithTransition(playPath, gameKey);
  };

  return (
    <div className="pr-bg">
      <div className="pr-frame" style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
        {/* Sticky Header */}
        <MobileHeader />

        {/* Scrollable Content */}
        <div style={{ flex: 1, overflow: "auto", padding: "16px" }}>
          {/* Welcome Text */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 14, opacity: 0.7, marginBottom: 4 }}>
              Welcome to
            </div>
            <div
              style={{
                fontSize: 28,
                fontWeight: 800,
                background: "linear-gradient(90deg, #4ECDC4 0%, #7B68EE 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              Kreation Arcade
            </div>
          </div>

          {/* Game Cards */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 16 }}>
            {gamesCatalog.map((game) => (
              <Card key={game.key} style={{ borderLeft: `4px solid ${game.color}` }}>
                <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: 16,
                      background: `${game.color}20`,
                      border: `1px solid ${game.color}40`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 28,
                    }}
                  >
                    {game.icon}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        marginBottom: 4,
                      }}
                    >
                      <span style={{ fontWeight: 700, fontSize: 16 }}>{game.name}</span>
                      <Badge text="LIVE" tone="teal" />
                    </div>
                    <p
                      style={{
                        margin: 0,
                        fontSize: 12,
                        opacity: 0.8,
                        lineHeight: 1.4,
                        marginBottom: 10,
                      }}
                    >
                      {game.short}
                    </p>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <span
                        style={{
                          fontSize: 11,
                          opacity: 0.6,
                          fontWeight: 600,
                        }}
                      >
                        {game.creditCost}
                      </span>
                      <Button
                        variant="primary"
                        onClick={() => handlePlayGame(game.key, game.playPath || "/")}
                        style={{ width: "auto", padding: "10px 24px", height: 40 }}
                      >
                        Play
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {/* Leaderboard Preview */}
          <Card title="Top Players" style={{ marginBottom: 12 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {leaderboardPreview.map((player, i) => (
                <ListRow
                  key={i}
                  left={<span>{i + 1}. {player.name}</span>}
                  sub={`Streak: ${player.streak}`}
                  right={<span>{player.points.toLocaleString()}</span>}
                />
              ))}
            </div>
            <button
              onClick={() => {
                play("tap");
                navigate("/leaderboard");
              }}
              style={{
                marginTop: 12,
                width: "100%",
                padding: "10px",
                borderRadius: 10,
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.10)",
                color: "rgba(255,255,255,0.7)",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              See All →
            </button>
          </Card>

          {/* Profile Strip */}
          <Card style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <Avatar seed="PLAYER" size={48} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 15 }}>PLAYER</div>
                <div style={{ fontSize: 11, opacity: 0.6, marginTop: 2 }}>Arcade Member</div>
              </div>
              <Badge text="Wallet" tone="purple" />
            </div>
          </Card>
        </div>

        {/* Bottom Navigation */}
        <div style={{ padding: "0 16px 16px" }}>
          <UnifiedNavBar items={navItems} active="play" onNavigate={handleNav} />
        </div>

        {/* Interstitial Overlay */}
        {showInterstitial && <InterstitialScreen {...interstitialProps} />}
      </div>
    </div>
  );
}
