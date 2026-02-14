import React from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { Badge } from "../components/Badge";
import { Seo } from "../components/site/Seo";
import { gamesCatalog } from "../content/gamesCatalog";
import { useSounds } from "../state/SoundProvider";
import { useInterstitial } from "../hooks/useInterstitial";
import { InterstitialScreen } from "../components/InterstitialScreen";

export default function GamesPage() {
  const navigate = useNavigate();
  const { play } = useSounds();
  const { showInterstitial, navigateWithTransition, interstitialProps } = useInterstitial();

  const handlePlayGame = (gameKey: string, playPath: string) => {
    play("tap");
    if (playPath) {
      navigateWithTransition(playPath, gameKey);
    }
  };

  const handleBack = () => {
    play("tap");
    navigate("/");
  };

  return (
    <>
      <Seo
        title="Kreation Studios Games • Games"
        description="Browse the Kreation Studios catalog."
        canonicalPath="/games"
      />

      <div style={{ padding: "16px 0" }}>
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            marginBottom: 20,
          }}
        >
          <button
            onClick={handleBack}
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.10)",
              color: "white",
              fontSize: 18,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            ←
          </button>
          <div>
            <div
              style={{
                fontSize: 24,
                fontWeight: 800,
                letterSpacing: 0.5,
              }}
            >
              Games
            </div>
            <div style={{ fontSize: 12, opacity: 0.6, marginTop: 2 }}>
              Three live titles from BuidLer Labs
            </div>
          </div>
        </div>

        {/* Live Games */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 24 }}>
          {gamesCatalog
            .filter((g) => g.status === "LIVE")
            .map((game) => (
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
                        fontSize: 13,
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

        {/* Coming Soon Section (if any) */}
        {gamesCatalog.some((g) => g.status === "SOON") && (
          <>
            <div
              style={{
                fontSize: 14,
                fontWeight: 700,
                letterSpacing: 1,
                textTransform: "uppercase",
                opacity: 0.7,
                marginBottom: 12,
              }}
            >
              Coming Soon
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {gamesCatalog
                .filter((g) => g.status === "SOON")
                .map((game) => (
                  <Card key={game.key} style={{ opacity: 0.7 }}>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                      <div
                        style={{
                          width: 56,
                          height: 56,
                          borderRadius: 16,
                          background: "rgba(255,255,255,0.06)",
                          border: "1px solid rgba(255,255,255,0.10)",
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
                          <Badge text="SOON" tone="purple" />
                        </div>
                        <p
                          style={{
                            margin: 0,
                            fontSize: 13,
                            opacity: 0.7,
                            lineHeight: 1.4,
                          }}
                        >
                          {game.short}
                        </p>
                      </div>
                    </div>
                  </Card>
                ))}
            </div>
          </>
        )}

        {/* CTA Section */}
        <Card style={{ marginTop: 24, textAlign: "center" }}>
          <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Jump in</div>
          <p style={{ margin: 0, fontSize: 13, opacity: 0.8, lineHeight: 1.5, marginBottom: 16 }}>
            Trade the tape in PrintR, hunt tiles in Seeker Tiles, or chase the jackpot in BuidL
            Lucky 8. All powered by arcade credits.
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
            <Button
              variant="primary"
              onClick={() => {
                play("tap");
                navigate("/store");
              }}
              style={{ width: "auto", padding: "12px 24px" }}
            >
              Buy Credits
            </Button>
          </div>
        </Card>
      </div>

      {/* Interstitial Overlay */}
      {showInterstitial && <InterstitialScreen {...interstitialProps} />}
    </>
  );
}
