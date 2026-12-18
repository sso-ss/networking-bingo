import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
export default defineConfig({
  root: "demo",
  base: "./",
  publicDir: "../public",
  plugins: [react()],
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  define: { "import.meta.env.VITE_DEMO_MODE": JSON.stringify("true") },
  build: { outDir: "../dist/demo", emptyOutDir: true },
});
