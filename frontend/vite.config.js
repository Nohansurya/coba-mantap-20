import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: "0.0.0.0",
    port: 5173,
    watch: {
      usePolling: true,
      interval: 1000,
      ignored: ["**/node_modules/**", "**/.git/**", "**/dist/**"],
    },
    proxy: {
      "/api": {
        target: process.env.VITE_BACKEND_URL || "http://backend:8000",
        changeOrigin: true,
      },
      "/storage": {
        target: process.env.VITE_BACKEND_URL || "http://backend:8000",
        changeOrigin: true,
      },
    },
  },
});
