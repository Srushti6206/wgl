/**
 * Frontend Browser Entrypoint (`frontend/src/main.tsx`)
 * =====================================================
 *
 * Overview:
 * Bootstraps the React 19 application tree into `#root` under `StrictMode` and
 * loads the global Tailwind CSS stylesheet (`index.css`).
 *
 * Use Cases:
 * 1. Vite Dev & Production Mount: Initializes the SPA in browser environments
 *    and logs application bootstrap at INFO level.
 */

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { App } from "./App";
import { logFunctionCall } from "./utils/logger";

/**
 * Mount the root React application into the DOM `#root` element.
 */
function bootstrapApplication(): void {
  logFunctionCall("bootstrapApplication");
  const rootElement = document.getElementById("root");
  if (!rootElement) {
    throw new Error("Root DOM element #root was not found in index.html.");
  }

  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

bootstrapApplication();
