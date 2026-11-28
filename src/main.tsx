import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { PipApp } from "./pip/PipApp";
import { LocalPlayer } from "./mobile/LocalPlayer";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { endIntro } from "./intro";
import { initializeVisualActivity } from "./lib/visualActivity";
import "./lib/platform";
import "./index.css";

const disposeVisualActivity = initializeVisualActivity();
import.meta.hot?.dispose(disposeVisualActivity);
endIntro();

/**
 * One bundle, two windows: the main app shell, and — when this renderer was
 * loaded with ?window=pip — the compact native miniplayer. The PiP window
 * renders no app shell and boots no audio engine; it is a pure view onto the
 * main window's playback state (see src/pip/).
 */
const isPipWindow = new URLSearchParams(window.location.search).get("window") === "pip";

ReactDOM.createRoot(document.getElementById("root")!).render(
  // The phone build has no desktop backend: it plays the phone's own files.
  import.meta.env.VITE_TARGET === "mobile" ? (
    <ErrorBoundary>
      <LocalPlayer />
    </ErrorBoundary>
  ) : isPipWindow ? (
    <ErrorBoundary>
      <PipApp />
    </ErrorBoundary>
  ) : (
    <React.StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </React.StrictMode>
  )
);
