/**
 * Root Application Shell (`frontend/src/App.tsx`)
 * ===============================================
 *
 * Overview:
 * Minimal Milestone 1 root component for **What Got Lost?**. Composes the
 * placeholder `Header` and the live `ConnectionIndicator` backed by the
 * `useBackendHealth` hook. Intentionally omits audio recording and learning
 * pipeline views, which are scheduled for subsequent milestones.
 *
 * Use Cases:
 * 1. Milestone 1 Verification: Confirms React + TypeScript + Vite + Tailwind CSS
 *    compile cleanly and communicate with FastAPI `/api/health` over CORS.
 * 2. Clean Extension Point: Serves as the top-level layout container for the
 *    upcoming 7-stage teach-back learning flow.
 */

import { ConnectionIndicator } from "./components/ConnectionIndicator";
import { Header } from "./components/Header";
import { useBackendHealth } from "./hooks/useBackendHealth";
import { logFunctionCall } from "./utils/logger";

/**
 * Render the Milestone 1 starter shell with header and live backend health status.
 */
export function App() {
  logFunctionCall("App.render");
  const { connection, refreshHealth } = useBackendHealth();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Header />
      <main className="mx-auto max-w-4xl px-6 py-12">
        <ConnectionIndicator
          connection={connection}
          onRefresh={refreshHealth}
        />
      </main>
    </div>
  );
}

export default App;
