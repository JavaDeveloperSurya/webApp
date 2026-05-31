import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg"],
      manifest: {
        name: "Telegrim Chat",
        short_name: "Telegrim",
        description: "Real-time chat app",
        theme_color: "#0088cc",
        background_color: "#0e1621",
        display: "standalone",
        start_url: "/",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
        ],
      },
      workbox: {
        navigateFallbackDenylist: [/^\/api/],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith("/api/messages"),
            handler: "NetworkFirst",
            options: { cacheName: "messages-cache" },
          },
        ],
      },
    }),
  ],
  server: { port: 5173 },
});
