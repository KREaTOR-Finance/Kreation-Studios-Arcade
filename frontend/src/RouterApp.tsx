import React from "react";
import { HashRouter, Routes, Route } from "react-router-dom";
import SiteLayout from "./layouts/SiteLayout";
import ArcadeLayout from "./layouts/ArcadeLayout";

// Site pages
import HomePage from "./pages/HomePage";
import GamesPage from "./pages/GamesPage";
import AboutPage from "./pages/AboutPage";
import SupportPage from "./pages/SupportPage";
import DevelopersPage from "./pages/DevelopersPage";
import PrintRLandingPage from "./pages/PrintRLandingPage";
import LegalPage from "./pages/LegalPage";
import AdminLeadsPage from "./pages/AdminLeadsPage";
import NotFoundPage from "./pages/NotFoundPage";

// Arcade screens
import { ArcadeHomeScreen } from "./screens/ArcadeHomeScreen";
import { ArcadeStoreScreen } from "./screens/ArcadeStoreScreen";
import { ArcadeProfileScreen } from "./screens/ArcadeProfileScreen";
import { ArcadeLeaderboardScreen } from "./screens/ArcadeLeaderboardScreen";

// Game shells
import { PrintrShell } from "./printr/PrintrShell";
import { SeekerTilesShell } from "./seekerTiles/SeekerTilesShell";
import { Lucky8Shell } from "./lucky8/Lucky8Shell";

// Site + App share one brand system. Games run under their own prefixes.
// Using HashRouter for itch.io iframe compatibility.
export default function RouterApp() {
  return (
    <HashRouter>
      <Routes>
        {/* Site Layout - marketing website (default home page) */}
        <Route element={<SiteLayout />}>
          {/* Website Home Page - the new "/" */}
          <Route path="/" element={<HomePage />} />
          
          {/* Other site pages */}
          <Route path="/games" element={<GamesPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/support" element={<SupportPage />} />
          <Route path="/developers" element={<DevelopersPage />} />
          <Route path="/admin/leads" element={<AdminLeadsPage />} />
          <Route path="/legal" element={<LegalPage />} />

          {/* PrintR Marketing landing */}
          <Route path="/printr/landing" element={<PrintRLandingPage />} />

          <Route path="/404" element={<NotFoundPage />} />
        </Route>

        {/* Arcade Layout - unified mobile experience */}
        <Route element={<ArcadeLayout />}>
          {/* Arcade Hub */}
          <Route path="/arcade" element={<ArcadeHomeScreen />} />
          
          {/* Arcade Store & Profile - standalone screens */}
          <Route path="/arcade/store" element={<ArcadeStoreScreen />} />
          <Route path="/arcade/profile" element={<ArcadeProfileScreen />} />
          <Route path="/arcade/leaderboard" element={<ArcadeLeaderboardScreen />} />

          {/* Game Shell Routes */}
          {/* PrintR App routes */}
          <Route path="/printr" element={<PrintrShell initialView="home" />} />
          <Route path="/printr/store" element={<PrintrShell initialView="store" />} />
          <Route path="/printr/profile" element={<PrintrShell initialView="profile" />} />
          <Route path="/printr/leaderboards" element={<PrintrShell initialView="leaderboard" />} />
          <Route path="/printr/progress" element={<PrintrShell initialView="progress" />} />

          {/* Seeker Tiles routes */}
          <Route path="/seeker-tiles" element={<SeekerTilesShell initialView="lobby" />} />
          <Route path="/seeker-tiles/history" element={<SeekerTilesShell initialView="history" />} />

          {/* BuidL Lucky 8 routes */}
          <Route path="/lucky8" element={<Lucky8Shell initialView="home" />} />
          <Route path="/lucky8/history" element={<Lucky8Shell initialView="history" />} />
        </Route>

        {/* Catch-all redirect */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </HashRouter>
  );
}