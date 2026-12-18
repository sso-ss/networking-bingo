import vinext from "vinext";
import { defineConfig } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig({
  server: { host: "127.0.0.1", watch: process.env.CODEX_SANDBOX === "seatbelt" ? { usePolling: true, useFsEvents: false } : undefined },
  plugins: [vinext(), cloudflare({ viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] }, inspectorPort: false })],
});
