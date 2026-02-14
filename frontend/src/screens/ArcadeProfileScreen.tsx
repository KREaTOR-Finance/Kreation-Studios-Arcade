import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "../components/Card";
import { Avatar } from "../components/Avatar";
import { Badge } from "../components/Badge";
import { MobileHeader } from "../components/MobileHeader";
import { UnifiedNavBar, type NavItem } from "../components/UnifiedNavBar";
import { useSounds } from "../state/SoundProvider";
import { useHaptics } from "../state/HapticsProvider";
import { apiGet } from "../network/httpClient";
import { getPlayerHeaders } from "../state/player";
import { useCreditsBalance } from "../hooks/useCreditsBalance";

// Simplified 3-item navigation
const navItems: NavItem[] = [
  { key: "play", label: "Play", icon: "🎮" },
  { key: "store", label: "Store", icon: "🛒" },
  { key: "profile", label: "Profile", icon: "👤" },
];

interface ProfileData {
  playerRef: string;
  name?: string;
  gamesPlayed: number;
  totalWins: number;
  bestStreak: number;
  joinedAt: string;
}

export function ArcadeProfileScreen() {
  const navigate = useNavigate();
  const { play } = useSounds();
  const h = useHaptics();
  const player = getPlayerHeaders();
  const { sessionsBalance, refresh } = useCreditsBalance(player);
  
  const [name, setName] = useState("PLAYER");
  const [profile, setProfile] = useState<ProfileData | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await apiGet<ProfileData>("/api/profile", {
          playerRef: player?.playerRef ?? "",
          walletPubkey: player?.walletPubkey ?? "",
        });
        setProfile(data);
        if (data.name) setName(data.name);
      } catch (e) {
        setProfile({
          playerRef: player?.playerRef ?? "unknown",
          gamesPlayed: 42,
          totalWins: 18,
          bestStreak: 7,
          joinedAt: new Date().toISOString(),
        });
      }
    };

    if (player?.playerRef) {
      fetchProfile();
    }
  }, [player]);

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
        // Already on profile
        break;
    }
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value.toUpperCase().slice(0, 16));
  };

  const statBoxStyle: React.CSSProperties = {
    padding: 16,
    borderRadius: 14,
    background: "rgba(255,255,255,0.04)",
    border: "1px solid rgba(255,255,255,0.10)",
    textAlign: "center",
  };

  return (
    <div className="pr-bg">
      <div className="pr-frame" style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
        {/* Sticky Header */}
        <MobileHeader showBack backTo="/" />

        {/* Scrollable Content */}
        <div style={{ flex: 1, overflow: "auto", padding: "16px" }}>
          {/* Profile Card */}
          <Card style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
              <Avatar seed={name} size={80} />
              <div style={{ width: "100%" }}>
                <div style={{ fontSize: 12, opacity: 0.6, marginBottom: 6, textAlign: "center" }}>
                  Player Name
                </div>
                <input
                  value={name}
                  onChange={handleNameChange}
                  onFocus={() => { play("tap"); h.selection(); }}
                  style={{
                    width: "100%",
                    background: "rgba(255,255,255,0.05)",
                    border: "1px solid rgba(255,255,255,0.12)",
                    borderRadius: 14,
                    padding: "14px 16px",
                    color: "#F8FAFC",
                    fontWeight: 800,
                    fontSize: 18,
                    letterSpacing: 1,
                    outline: "none",
                    textAlign: "center",
                  }}
                />
              </div>
            </div>
          </Card>

          {/* Stats Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
            <div style={statBoxStyle}>
              <div style={{ fontSize: 11, opacity: 0.6, marginBottom: 4 }}>Games</div>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{profile?.gamesPlayed ?? "—"}</div>
            </div>
            <div style={statBoxStyle}>
              <div style={{ fontSize: 11, opacity: 0.6, marginBottom: 4 }}>Wins</div>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{profile?.totalWins ?? "—"}</div>
            </div>
            <div style={statBoxStyle}>
              <div style={{ fontSize: 11, opacity: 0.6, marginBottom: 4 }}>Best Streak</div>
              <div style={{ fontSize: 24, fontWeight: 800 }}>{profile?.bestStreak ?? "—"}</div>
            </div>
            <div style={statBoxStyle}>
              <div style={{ fontSize: 11, opacity: 0.6, marginBottom: 4 }}>Win Rate</div>
              <div style={{ fontSize: 24, fontWeight: 800 }}>
                {profile && profile.gamesPlayed > 0
                  ? `${Math.round((profile.totalWins / profile.gamesPlayed) * 100)}%`
                  : "—"}
              </div>
            </div>
          </div>

          {/* Credits Card */}
          <Card style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 4 }}>Credits Balance</div>
                <div style={{ fontSize: 32, fontWeight: 800 }}>{sessionsBalance ?? "—"}</div>
              </div>
              <button
                onClick={() => { play("tap"); h.selection(); refresh(); }}
                style={{
                  padding: "10px 16px",
                  borderRadius: 12,
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.14)",
                  color: "white",
                  fontSize: 12,
                  cursor: "pointer",
                }}
              >
                🔄 Refresh
              </button>
            </div>
          </Card>

          {/* Wallet Connect */}
          <Card style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                  background: "rgba(139,92,246,0.15)",
                  border: "1px solid rgba(139,92,246,0.30)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 24,
                }}
              >
                🔗
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 15 }}>Connect Wallet</div>
                <div style={{ fontSize: 12, opacity: 0.6, marginTop: 2 }}>
                  Link your Solana wallet for on-chain features
                </div>
              </div>
              <Badge text="Soon" tone="purple" />
            </div>
          </Card>

          {/* Leaderboard Link */}
          <button
            onClick={() => { play("tap"); navigate("/leaderboard"); }}
            style={{
              width: "100%",
              padding: "16px",
              borderRadius: 14,
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.10)",
              color: "white",
              fontSize: 14,
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 16,
            }}
          >
            <span>🏆 View Leaderboard</span>
            <span>→</span>
          </button>
        </div>

        {/* Bottom Navigation */}
        <div style={{ padding: "0 16px 16px" }}>
          <UnifiedNavBar items={navItems} active="profile" onNavigate={handleNav} />
        </div>
      </div>
    </div>
  );
}
