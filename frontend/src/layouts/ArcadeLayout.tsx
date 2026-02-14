import React from "react";
import { Outlet, useLocation } from "react-router-dom";
import { HapticsProvider } from "../state/HapticsProvider";
import { SoundProvider } from "../state/SoundProvider";

// Game routes that have their own shell wrappers
const gameRoutes = ["/printr", "/seeker-tiles", "/lucky8"];

function isGameRoute(pathname: string): boolean {
  return gameRoutes.some((route) => pathname.startsWith(route));
}

export default function ArcadeLayout() {
  const location = useLocation();
  const isGame = isGameRoute(location.pathname);

  if (isGame) {
    // Game shells have their own HapticsProvider and SoundProvider
    return <Outlet />;
  }

  // Non-game routes get the arcade layout wrapper
  return (
    <div className="pr-bg">
      <div className="pr-frame">
        <HapticsProvider>
          <SoundProvider>
            <Outlet />
          </SoundProvider>
        </HapticsProvider>
      </div>
    </div>
  );
}
