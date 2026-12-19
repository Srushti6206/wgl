/**
 * Vite Client Ambient Type Declarations (`frontend/src/vite-env.d.ts`)
 * ====================================================================
 *
 * Overview:
 * Injects Vite's built-in client ambient types (`vite/client`) into the
 * TypeScript compilation context (`tsconfig.app.json`).
 *
 * Use Cases:
 * 1. Environment Variable Typing: Enables type-safe access to `import.meta.env`
 *    (such as `VITE_API_BASE_URL` in `src/config.ts`) during `tsc -b` builds.
 * 2. Static Asset Imports: Provides module declarations for CSS, SVG, and
 *    media asset imports handled by Vite.
 */

/// <reference types="vite/client" />
