/**
 * Vite Build & Dev Server Configuration (`frontend/vite.config.ts`)
 * =================================================================
 *
 * Overview:
 * Configures the Vite bundler and local development server for the
 * **What Got Lost?** React + TypeScript + Tailwind CSS frontend. Registers
 * `@vitejs/plugin-react` for Fast Refresh JSX compilation and
 * `@tailwindcss/vite` for zero-config Tailwind CSS v4 utility generation.
 *
 * Use Cases:
 * 1. Local Development (`npm run dev`): Serves the frontend on port 5173,
 *    matching `ALLOWED_ORIGINS=http://localhost:5173` on the FastAPI backend.
 * 2. Production Bundling (`npm run build`): Compiles TypeScript and emits
 *    optimized static assets into `frontend/dist/`.
 */

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
  },
});
