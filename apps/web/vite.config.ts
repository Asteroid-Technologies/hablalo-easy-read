import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const API_TARGET = "http://127.0.0.1:8787";
const API_PROXY = { "/api": API_TARGET };

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@brand": fileURLToPath(new URL("../../brand", import.meta.url)),
    },
  },
  build: {
    assetsInlineLimit: 0,
    license: { fileName: "third-party-licenses.md" },
  },
  server: {
    proxy: API_PROXY,
  },
  preview: {
    proxy: API_PROXY,
  },
});
