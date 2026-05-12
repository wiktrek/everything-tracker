import { defineConfig } from "@solidjs/start/config";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  ssr: false,
  vite: {
    plugins: [tailwindcss()],
    server: {
      port: 5173,
      proxy: {
        "/api": "http://localhost:8080",
      },
    },
    build: {
      outDir: "../backend/web/dist",
      emptyOutDir: true,
    },
  },
});
