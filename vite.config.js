import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
  resolve: {
    alias: {
      "@last-lantern/shared": fileURLToPath(
        new URL("./shared/index.ts", import.meta.url),
      ),
    },
  },
  build: {
    rollupOptions: { input: { showcase: "index.html", play: "play.html" } },
  },
});
