import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile()],
  // GitHub Pages serves project sites from /<repo>/. Set VITE_BASE=/ (or your
  // own path) when deploying a fork or a custom domain, so the repo name is not
  // baked into the build.
  base: process.env.VITE_BASE ?? "/3D-solar-system/",
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  server: {
    // Accept proxied dev hosts (GitHub Codespaces, Gitpod, container previews).
    // This only affects the dev server, not the production build.
    allowedHosts: true,
  },
});
