import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

/** GitHub Pages project sites live at /<repo>/. Set VITE_BASE_PATH in CI; `./` stays portable. */
function pagesBase(): string {
  const raw = process.env.VITE_BASE_PATH?.trim();
  if (!raw || raw === "." || raw === "./") return "./";
  const prefixed = raw.startsWith("/") || raw.startsWith("./") ? raw : `/${raw}`;
  return prefixed.endsWith("/") ? prefixed : `${prefixed}/`;
}

const base = pagesBase();

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icons/*.png", "fonts/OFL.txt", "favicon.svg"],
      manifest: {
        id: base,
        name: "መጽሐፍ — Amharic Bible",
        short_name: "መጽሐፍ",
        description: "Offline Amharic Bible (1954), SERA, King James Version, and World English Bible.",
        lang: "am",
        dir: "ltr",
        display: "standalone",
        orientation: "any",
        start_url: base,
        scope: base,
        background_color: "#f3efe6",
        theme_color: "#1c1712",
        categories: ["books", "education"],
        icons: [
          { src: `${base}icons/icon-192.png`, sizes: "192x192", type: "image/png", purpose: "any" },
          { src: `${base}icons/icon-512.png`, sizes: "512x512", type: "image/png", purpose: "any" },
          { src: `${base}icons/icon-maskable-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        cacheId: "metshaf-notranslate",
        globPatterns: ["**/*.{js,css,html,svg,png,woff2,ttf,txt,json,dat,ico}"],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        navigateFallback: "index.html",
      },
    }),
  ],
});
