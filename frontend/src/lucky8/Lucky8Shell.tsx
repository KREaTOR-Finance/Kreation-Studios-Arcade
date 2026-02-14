import React from "react";
import { SoundProvider } from "../state/SoundProvider";
import { HapticsProvider } from "../state/HapticsProvider";
import { UnifiedNavBar } from "../components/UnifiedNavBar";
import { useLucky8Game, type Lucky8View } from "./useLucky8Game";
import { Lucky8HomeScreen } from "./screens/Lucky8HomeScreen";
import { TicketBuilderScreen } from "./screens/TicketBuilderScreen";
import { DrawResultScreen } from "./screens/DrawResultScreen";
import { DrawHistoryScreen } from "./screens/DrawHistoryScreen";
import { MyTicketsScreen } from "./screens/MyTicketsScreen";

const navItems = [
  { key: "home", label: "Home", icon: "🎱" },
  { key: "builder", label: "Ticket", icon: "🎫" },
  { key: "mytickets", label: "My Picks", icon: "📋" },
  { key: "history", label: "History", icon: "🏆" },
];

export function Lucky8Shell({ initialView }: { initialView?: Lucky8View }) {
  const game = useLucky8Game();

  React.useEffect(() => {
    if (initialView) game.navigate(initialView);
  }, [initialView]);

  return (
    <div className="pr-bg">
      <div className="pr-frame">
        <HapticsProvider>
          <SoundProvider>
            {game.state.view === "home" && <Lucky8HomeScreen game={game} />}
            {game.state.view === "builder" && <TicketBuilderScreen game={game} />}
            {game.state.view === "results" && <DrawResultScreen game={game} />}
            {game.state.view === "history" && <DrawHistoryScreen game={game} />}
            {game.state.view === "mytickets" && <MyTicketsScreen game={game} />}

            <UnifiedNavBar
              items={navItems}
              active={game.state.view === "results" ? "home" : game.state.view}
              onNavigate={(k) => game.navigate(k as Lucky8View)}
              backTo="/"
            />
          </SoundProvider>
        </HapticsProvider>
      </div>
    </div>
  );
}
