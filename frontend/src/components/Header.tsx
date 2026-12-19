/**
 * Application Header Component (`frontend/src/components/Header.tsx`)
 * ===================================================================
 *
 * Overview:
 * Renders the clean, minimal Milestone 1 placeholder header for
 * **What Got Lost?** alongside its concise subtitle. Split into its own
 * component so future milestones can add language selector controls or
 * learning-stage breadcrumbs without bloating `App.tsx`.
 *
 * Use Cases:
 * 1. Brand Identity: Clearly identifies the application ("What Got Lost?")
 *    at the top of the viewport.
 * 2. Progressive Enhancement: Provides a dedicated top-bar container ready for
 *    Milestone 2+ stage navigation.
 */

import { APP_CONFIG } from "../config";
import { logFunctionCall } from "../utils/logger";

/**
 * Render the minimal "What Got Lost?" page header.
 */
export function Header() {
  logFunctionCall("Header.render", { title: APP_CONFIG.appTitle });

  return (
    <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur">
      <div className="mx-auto flex max-w-4xl flex-col gap-1 px-6 py-5 sm:flex-row sm:items-baseline sm:justify-between">
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          {APP_CONFIG.appTitle}
        </h1>
        <p className="text-sm text-slate-400">{APP_CONFIG.appSubtitle}</p>
      </div>
    </header>
  );
}
