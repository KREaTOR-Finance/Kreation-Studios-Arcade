import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "../components/Card";
import { CreditPackCard } from "../components/CreditPackCard";
import { MobileHeader } from "../components/MobileHeader";
import { UnifiedNavBar, type NavItem } from "../components/UnifiedNavBar";
import { useSounds } from "../state/SoundProvider";
import { useHaptics } from "../state/HapticsProvider";
import { apiPost } from "../network/httpClient";
import { getPlayerHeaders } from "../state/player";
import { useCreditsBalance } from "../hooks/useCreditsBalance";

// Simplified 3-item navigation
const navItems: NavItem[] = [
  { key: "play", label: "Play", icon: "🎮" },
  { key: "store", label: "Store", icon: "🛒" },
  { key: "profile", label: "Profile", icon: "👤" },
];

type Bundle = "BUNDLE_10" | "BUNDLE_100" | "RESET_POINTS";

export function ArcadeStoreScreen() {
  const navigate = useNavigate();
  const { play } = useSounds();
  const h = useHaptics();
  const player = getPlayerHeaders();
  const { sessionsBalance, refresh } = useCreditsBalance(player);
  const [busy, setBusy] = useState<Bundle | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleNav = (key: string) => {
    play("tap");
    switch (key) {
      case "play":
        navigate("/");
        break;
      case "store":
        // Already on store
        break;
      case "profile":
        navigate("/profile");
        break;
    }
  };

  const buy = async (bundle: Bundle) => {
    play("tap");
    h.selection();
    setError(null);
    setBusy(bundle);
    try {
      const r = await apiPost<{ ok: boolean; url: string }>(
        `/api/payments/stripe/checkout`,
        { bundle },
        player
      );
      const openLink = (window as any).Telegram?.WebApp?.openLink;
      if (openLink) openLink(r.url);
      else window.location.href = r.url;
    } catch (e: any) {
      setError(e?.message ?? "checkout_error");
      setBusy(null);
    }
  };

  return (
    <div className="pr-bg">
      <div className="pr-frame" style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
        {/* Sticky Header */}
        <MobileHeader showBack backTo="/" />

        {/* Scrollable Content */}
        <div style={{ flex: 1, overflow: "auto", padding: "16px" }}>
          {/* Current Balance Display */}
          <Card style={{ marginBottom: 16, textAlign: "center", background: "linear-gradient(135deg, rgba(59,130,246,0.15), rgba(139,92,246,0.15))" }}>
            <div style={{ fontSize: 13, opacity: 0.7, marginBottom: 8 }}>Current Balance</div>
            <div style={{ fontSize: 48, fontWeight: 800, marginBottom: 8 }}>
              {sessionsBalance ?? "—"}
            </div>
            <div style={{ fontSize: 12, opacity: 0.6 }}>
              Credits available for gameplay
            </div>
            <button
              onClick={() => { play("tap"); refresh(); }}
              style={{
                marginTop: 12,
                padding: "8px 16px",
                borderRadius: 10,
                background: "rgba(255,255,255,0.1)",
                border: "1px solid rgba(255,255,255,0.15)",
                color: "white",
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              🔄 Refresh
            </button>
          </Card>

          {/* Credit Packs */}
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, opacity: 0.9 }}>
            Buy Credits
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 16 }}>
            <CreditPackCard
              title="Starter Pack"
              tokens={40}
              price="$10"
              highlight="Most Popular"
              onBuy={() => buy("BUNDLE_10")}
              disabled={busy !== null}
              busy={busy === "BUNDLE_10"}
            />
            <CreditPackCard
              title="Pro Pack"
              tokens={500}
              price="$100"
              highlight="Best Value"
              onBuy={() => buy("BUNDLE_100")}
              disabled={busy !== null}
              busy={busy === "BUNDLE_100"}
            />
          </div>

          {/* Points Reset */}
          <Card style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>Points Reset</div>
            <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 12 }}>
              Reset your points back to zero. Your streak will be preserved.
            </div>
            <button
              disabled={busy !== null}
              onClick={() => buy("RESET_POINTS")}
              style={{
                width: "100%",
                height: 44,
                borderRadius: 12,
                border: "1px solid rgba(255,255,255,0.10)",
                background: busy
                  ? "rgba(255,255,255,0.05)"
                  : "linear-gradient(135deg, rgba(34,211,238,0.92), rgba(59,130,246,0.92))",
                color: "#F8FAFC",
                fontWeight: 700,
                letterSpacing: 0.5,
                cursor: busy ? "not-allowed" : "pointer",
                opacity: busy ? 0.6 : 1,
              }}
            >
              {busy === "RESET_POINTS" ? "Processing..." : "Reset for $5"}
            </button>
          </Card>

          {error && (
            <div style={{ padding: 12, borderRadius: 10, background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", fontSize: 12, color: "rgba(239,68,68,0.9)", marginBottom: 16 }}>
              {error}
            </div>
          )}

          {/* Payment Info */}
          <div style={{ fontSize: 11, opacity: 0.5, textAlign: "center", lineHeight: 1.5 }}>
            Payments processed securely via Stripe.
            <br />
            Crypto payments with SOL/SKR coming soon.
          </div>
        </div>

        {/* Bottom Navigation */}
        <div style={{ padding: "0 16px 16px" }}>
          <UnifiedNavBar items={navItems} active="store" onNavigate={handleNav} />
        </div>
      </div>
    </div>
  );
}
