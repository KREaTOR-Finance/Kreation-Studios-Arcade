import React, { useState, useEffect } from "react";
import ReactDOM from "react-dom/client";
import RouterApp from "./RouterApp";
import { SplashScreen } from "./components/SplashScreen";
import "./styles/tokens.css";
import "./styles/app.css";

function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [splashMode, setSplashMode] = useState<"auto" | "action">("auto");

  useEffect(() => {
    // Check if user has already been welcomed this session
    const hasWelcomed = sessionStorage.getItem("ks_welcomed");
    if (hasWelcomed) {
      setSplashMode("auto");
    } else {
      setSplashMode("action");
    }
  }, []);

  return (
    <>
      {showSplash && (
        <SplashScreen
          mode={splashMode}
          onComplete={() => setShowSplash(false)}
        />
      )}
      <RouterApp />
    </>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
