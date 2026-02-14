import React from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "../components/Card";
import { Badge } from "../components/Badge";
import { MobileHeader } from "../components/MobileHeader";
import { UnifiedNavBar, type NavItem } from "../components/UnifiedNavBar";
import { useSounds } from "../state/SoundProvider";

// Simplified 3-item navigation
const navItems: NavItem[] = [
  { key: "play", label: "Play", icon: "🎮" },
  { key: "store", label: "Store", icon: "🛒" },
  { key: "profile", label: "Profile", icon: "👤" },
];

// Mock leaderboard data
const leaderboardData = [
  { rank: 1, name: "NEONWOLF", points: 24550, streak: 18, tier: "LEGEND", change: "up" },
  { rank: 2, name: "ARCADIA", points: 22110, streak: 14, tier: "BOLD", change: "same" },
  { rank: 3, name: "BYTEKING", points: 19840, streak: 12, tier: "SAFE", change: "up" },
  { rank: 4, name: "CRYPTOQUEEN", points: 18720, streak: 9, tier: "BOLD", change: "down" },
  { rank: 5, name: "SOLANASTR", points: 17250, streak: 8, tier: "BOLD", change: "same" },
  { rank: 6, name: "BLOCKHunter", points: 16500, streak: 6, tier: "SAFE", change: "up" },
  { rank: 7, name: "NFTWARRIOR", points: 15800, streak: 5, tier: "SAFE", change: "up" },
  { rank: 8, name: "DEGENKING", points: 14200, streak: 4, tier: "SAFE", change: "down" },
  { rank: 9, name: "HODLMASTER", points: 13100, streak: 3, tier: "SAFE", change: "same" },
  { rank: 10, name: "WHALEWATCH", points: 12500, streak: 2, tier: "SAFE", change: "same" },
];

const playerData = {
  rank: 47,
  name: "YOU",
  points: 8450,
  streak: 5,
  tier: "SAFE",
};

export function ArcadeLeaderboardScreen() {
  const navigate = useNavigate();
  const { play } = useSounds();

  const handleNav = (key: string) => {
    play("tap");
    switch (key) {
      case "play":
        navigate("/");
        break;
      case "store":
        navigate("/store");
        break;
      case "profile":
        navigate("/profile");
        break;
    }
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return "🥇";
    if (rank === 2) return "🥈";
    if (rank === 3) return "🥉";
    return `#${rank}`;
  };

  const getChangeIcon = (change: string) => {
    switch (change) {
      case "up":
        return <span style={{ color: "#22C55E" }}>↑</span>;
      case "down":
        return <span style={{ color: "#EF4444" }}>↓</span>;
      default:
        return <span style={{ color: "rgba(255,255,255,0.3)" }}>−</span>;
    }
  };

  return (
    <div className="pr-bg">
      <div className="pr-frame" style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
        {/* Sticky Header */}
        <MobileHeader showBack backTo="/" />

        {/* Scrollable Content */}
        <div style={{ flex: 1, overflow: "auto", padding: "16px" }}>
          {/* Leaderboard Card */}
          <Card style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div style={{ fontSize: 18, fontWeight: 800 }}>Top Players</div>
              <Badge text="Weekly" tone="teal" />
            </div>
            <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 16 }}>
              Rankings reset weekly. Keep your streak alive to climb faster!
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {leaderboardData.map((player) => (
                <div
                  key={player.rank}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    padding: "12px",
                    borderRadius: 12,
                    background: player.rank <= 3 ? "rgba(255,255,255,0.06)" : "transparent",
                    border: player.rank <= 3 ? "1px solid rgba(255,255,255,0.10)" : "none",
                  }}
                >
                  <div style={{ width: 36, fontWeight: 800, fontSize: 14 }}>
                    {getRankIcon(player.rank)}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{player.name}</div>
                    <div style={{ fontSize: 11, opacity: 0.6 }}>
                      {player.tier} • Streak: {player.streak}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontWeight: 800, fontSize: 14 }}>
                      {player.points.toLocaleString()}
                    </div>
                    <div style={{ fontSize: 11 }}>{getChangeIcon(player.change)}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Your Position */}
          <Card style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Your Position</div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "14px",
                borderRadius: 12,
                background: "linear-gradient(135deg, rgba(59,130,246,0.15), rgba(139,92,246,0.15))",
                border: "1px solid rgba(59,130,246,0.30)",
              }}
            >
              <div style={{ width: 44, fontWeight: 800, fontSize: 16 }}>
                #{playerData.rank}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{playerData.name}</div>
                <div style={{ fontSize: 11, opacity: 0.6 }}>
                  {playerData.tier} • Streak: {playerData.streak}
                </div>
              </div>
              <div style={{ fontWeight: 800, fontSize: 16 }}>
                {playerData.points.toLocaleString()}
              </div>
            </div>
            <div style={{ marginTop: 12, fontSize: 12, opacity: 0.7, textAlign: "center" }}>
              You need <b>{(leaderboardData[9].points - playerData.points).toLocaleString()}</b> more points for top 10!
            </div>
          </Card>
        </div>

        {/* Bottom Navigation */}
        <div style={{ padding: "0 16px 16px" }}>
          <UnifiedNavBar items={navItems} active="play" onNavigate={handleNav} />
        </div>
      </div>
    </div>
  );
}
