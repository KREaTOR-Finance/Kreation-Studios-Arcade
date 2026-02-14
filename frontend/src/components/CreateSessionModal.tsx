import React, { useState } from "react";
import { Card } from "./Card";
import { Button } from "./Button";
import { Badge } from "./Badge";
import { API_BASE } from "../network/httpClient";
import { getPlayerHeaders } from "../state/player";

interface CreateSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSessionCreated: () => void;
  creditsBalance: number;
}

type DurationOption = {
  multiplier: number;
  label: string;
  minutes: number;
  cost: number;
};

const DURATION_OPTIONS: DurationOption[] = [
  { multiplier: 1, label: "1x", minutes: 20, cost: 1 },
  { multiplier: 2, label: "2x", minutes: 40, cost: 2 },
  { multiplier: 3, label: "3x", minutes: 60, cost: 3 },
];

export function CreateSessionModal({ isOpen, onClose, onSessionCreated, creditsBalance }: CreateSessionModalProps) {
  const [assetName, setAssetName] = useState("");
  const [creatorShoutout, setCreatorShoutout] = useState("");
  const [selectedDuration, setSelectedDuration] = useState<DurationOption>(DURATION_OPTIONS[0]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const canAfford = creditsBalance >= selectedDuration.cost;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!assetName.trim()) {
      setError("Please enter an asset name");
      return;
    }

    if (assetName.length > 32) {
      setError("Asset name must be 32 characters or less");
      return;
    }

    if (!canAfford) {
      setError(`Need ${selectedDuration.cost} credits, you have ${creditsBalance}`);
      return;
    }

    setIsLoading(true);

    try {
      const player = getPlayerHeaders();
      const idemKey = `create_${Date.now()}_${Math.random().toString(36).slice(2)}`;

      const response = await fetch(`${API_BASE}/api/sessions/create`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-printr-player": player.playerRef,
          "Idempotency-Key": idemKey,
        },
        body: JSON.stringify({
          assetName: assetName.trim(),
          creatorShoutout: creatorShoutout.trim() || undefined,
          durationMultiplier: selectedDuration.multiplier,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.error === "INSUFFICIENT_CREDITS") {
          setError(`Need ${data.required} credits, you have ${data.balance}`);
        } else if (data.error === "RATE_LIMITED") {
          setError("Too many attempts. Please wait a moment.");
        } else {
          setError(data.error || "Failed to create session");
        }
        return;
      }

      // Success
      setAssetName("");
      setCreatorShoutout("");
      setSelectedDuration(DURATION_OPTIONS[0]);
      onSessionCreated();
      onClose();
    } catch (err) {
      setError("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // 16-bit pixel art styling
  const pixelBorder = {
    boxShadow: `
      -4px 0 0 0 #9945FF,
      4px 0 0 0 #9945FF,
      0 -4px 0 0 #9945FF,
      0 4px 0 0 #9945FF,
      -4px -4px 0 0 #14F195,
      4px -4px 0 0 #14F195,
      -4px 4px 0 0 #14F195,
      4px 4px 0 0 #14F195
    `,
  };

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(11, 13, 18, 0.95)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: 16,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          backgroundColor: "#0F1320",
          borderRadius: 4,
          padding: 24,
          maxWidth: 420,
          width: "100%",
          ...pixelBorder,
        }}
      >
        {/* Pixel Art Header */}
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <div
            style={{
              fontSize: 24,
              fontWeight: 800,
              color: "#14F195",
              textTransform: "uppercase",
              letterSpacing: 4,
              textShadow: "2px 2px 0 #9945FF",
              fontFamily: "monospace",
            }}
          >
            ⚡ CREATE SESSION
          </div>
          <div
            style={{
              fontSize: 11,
              color: "rgba(234, 240, 255, 0.6)",
              marginTop: 4,
              fontFamily: "monospace",
            }}
          >
            Host your own PrintR session
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Asset Name Input */}
          <div style={{ marginBottom: 16 }}>
            <label
              style={{
                display: "block",
                fontSize: 12,
                fontWeight: 700,
                color: "#EAF0FF",
                marginBottom: 8,
                textTransform: "uppercase",
                letterSpacing: 1,
                fontFamily: "monospace",
              }}
            >
              Asset Name *
            </label>
            <input
              type="text"
              value={assetName}
              onChange={(e) => setAssetName(e.target.value)}
              placeholder="e.g., MOONSHOT-69"
              maxLength={32}
              style={{
                width: "100%",
                padding: "12px 16px",
                backgroundColor: "#12172A",
                border: "2px solid rgba(153, 69, 255, 0.4)",
                borderRadius: 4,
                color: "#EAF0FF",
                fontSize: 14,
                fontFamily: "monospace",
                outline: "none",
                boxSizing: "border-box",
              }}
            />
            <div
              style={{
                fontSize: 10,
                color: "rgba(234, 240, 255, 0.5)",
                marginTop: 4,
                fontFamily: "monospace",
              }}
            >
              {assetName.length}/32 characters
            </div>
          </div>

          {/* Creator Shoutout */}
          <div style={{ marginBottom: 16 }}>
            <label
              style={{
                display: "block",
                fontSize: 12,
                fontWeight: 700,
                color: "#EAF0FF",
                marginBottom: 8,
                textTransform: "uppercase",
                letterSpacing: 1,
                fontFamily: "monospace",
              }}
            >
              Creator Shoutout (optional)
            </label>
            <input
              type="text"
              value={creatorShoutout}
              onChange={(e) => setCreatorShoutout(e.target.value)}
              placeholder="e.g., To the moon! 🚀"
              maxLength={50}
              style={{
                width: "100%",
                padding: "12px 16px",
                backgroundColor: "#12172A",
                border: "2px solid rgba(153, 69, 255, 0.4)",
                borderRadius: 4,
                color: "#EAF0FF",
                fontSize: 14,
                fontFamily: "monospace",
                outline: "none",
                boxSizing: "border-box",
              }}
            />
            <div
              style={{
                fontSize: 10,
                color: "rgba(234, 240, 255, 0.5)",
                marginTop: 4,
                fontFamily: "monospace",
              }}
            >
              {creatorShoutout.length}/50 characters
            </div>
          </div>

          {/* Duration Selection */}
          <div style={{ marginBottom: 20 }}>
            <label
              style={{
                display: "block",
                fontSize: 12,
                fontWeight: 700,
                color: "#EAF0FF",
                marginBottom: 8,
                textTransform: "uppercase",
                letterSpacing: 1,
                fontFamily: "monospace",
              }}
            >
              Session Duration
            </label>
            <div style={{ display: "flex", gap: 8 }}>
              {DURATION_OPTIONS.map((option) => (
                <button
                  key={option.multiplier}
                  type="button"
                  onClick={() => setSelectedDuration(option)}
                  style={{
                    flex: 1,
                    padding: "12px 8px",
                    backgroundColor:
                      selectedDuration.multiplier === option.multiplier
                        ? "#14F195"
                        : "#12172A",
                    border:
                      selectedDuration.multiplier === option.multiplier
                        ? "2px solid #14F195"
                        : "2px solid rgba(153, 69, 255, 0.4)",
                    borderRadius: 4,
                    color:
                      selectedDuration.multiplier === option.multiplier
                        ? "#0B0D12"
                        : "#EAF0FF",
                    fontSize: 12,
                    fontWeight: 700,
                    fontFamily: "monospace",
                    cursor: "pointer",
                    textAlign: "center",
                  }}
                >
                  <div>{option.label}</div>
                  <div style={{ fontSize: 10, opacity: 0.8, marginTop: 2 }}>
                    {option.minutes}m
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Cost Display */}
          <div
            style={{
              backgroundColor: "#12172A",
              border: "2px solid rgba(20, 241, 149, 0.3)",
              borderRadius: 4,
              padding: 16,
              marginBottom: 20,
              textAlign: "center",
            }}
          >
            <div
              style={{
                fontSize: 11,
                color: "rgba(234, 240, 255, 0.6)",
                textTransform: "uppercase",
                letterSpacing: 1,
                fontFamily: "monospace",
                marginBottom: 4,
              }}
            >
              Cost to Create
            </div>
            <div
              style={{
                fontSize: 28,
                fontWeight: 800,
                color: canAfford ? "#14F195" : "#FF4D6D",
                fontFamily: "monospace",
              }}
            >
              {selectedDuration.cost} CREDIT{selectedDuration.cost > 1 ? "S" : ""}
            </div>
            <div
              style={{
                fontSize: 11,
                color: canAfford ? "rgba(20, 241, 149, 0.7)" : "rgba(255, 77, 109, 0.7)",
                fontFamily: "monospace",
                marginTop: 4,
              }}
            >
              You have {creditsBalance} credit{creditsBalance !== 1 ? "s" : ""}
            </div>
          </div>

          {/* Error Display */}
          {error && (
            <div
              style={{
                backgroundColor: "rgba(255, 77, 109, 0.15)",
                border: "2px solid rgba(255, 77, 109, 0.4)",
                borderRadius: 4,
                padding: 12,
                marginBottom: 16,
                color: "#FF4D6D",
                fontSize: 12,
                fontFamily: "monospace",
                textAlign: "center",
              }}
            >
              ⚠ {error}
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ display: "flex", gap: 12 }}>
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              style={{
                flex: 1,
                padding: "14px 20px",
                backgroundColor: "transparent",
                border: "2px solid rgba(234, 240, 255, 0.3)",
                borderRadius: 4,
                color: "rgba(234, 240, 255, 0.8)",
                fontSize: 12,
                fontWeight: 700,
                fontFamily: "monospace",
                cursor: "pointer",
                textTransform: "uppercase",
                letterSpacing: 1,
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || !canAfford}
              style={{
                flex: 2,
                padding: "14px 20px",
                backgroundColor: canAfford ? "#14F195" : "#1a3d2e",
                border: "2px solid",
                borderColor: canAfford ? "#14F195" : "rgba(20, 241, 149, 0.3)",
                borderRadius: 4,
                color: canAfford ? "#0B0D12" : "rgba(20, 241, 149, 0.5)",
                fontSize: 12,
                fontWeight: 800,
                fontFamily: "monospace",
                cursor: canAfford ? "pointer" : "not-allowed",
                textTransform: "uppercase",
                letterSpacing: 2,
                boxShadow: canAfford ? "0 4px 0 #0d9f5e" : "none",
              }}
            >
              {isLoading ? "CREATING..." : "CREATE SESSION"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
