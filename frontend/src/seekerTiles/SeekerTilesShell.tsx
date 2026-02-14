import React from "react";
import { SoundProvider } from "../state/SoundProvider";
import { HapticsProvider } from "../state/HapticsProvider";
import { UnifiedNavBar } from "../components/UnifiedNavBar";
import { useSeekerTilesGame, type SeekerView } from "./useSeekerTilesGame";
import { LobbyScreen } from "./screens/LobbyScreen";
import { QueueScreen } from "./screens/QueueScreen";
import { GameScreen } from "./screens/GameScreen";
import { ResultScreen } from "./screens/ResultScreen";
import { HistoryScreen } from "./screens/HistoryScreen";

const navItems = [
  { key: "lobby", label: "Lobby", icon: "🎯" },
  { key: "history", label: "History", icon: "📋" },
];

export function SeekerTilesShell({ initialView }: { initialView?: SeekerView }) {
  const game = useSeekerTilesGame();

  React.useEffect(() => {
    if (initialView) game.navigate(initialView);
  }, [initialView]);

  return (
    <div className="pr-bg">
      <div className="pr-frame">
        <HapticsProvider>
          <SoundProvider>
            {game.state.view === "lobby" && <LobbyScreen game={game} />}
            {game.state.view === "queue" && <QueueScreen game={game} />}
            {game.state.view === "game" && <GameScreen game={game} />}
            {game.state.view === "result" && <ResultScreen game={game} />}
            {game.state.view === "history" && <HistoryScreen game={game} />}

            <UnifiedNavBar
              items={navItems}
              active={
                game.state.view === "game" || game.state.view === "result" || game.state.view === "queue"
                  ? "lobby"
                  : game.state.view
              }
              onNavigate={(k) => game.navigate(k as SeekerView)}
              backTo="/"
            />
          </SoundProvider>
        </HapticsProvider>
      </div>
    </div>
  );
}
