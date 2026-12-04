import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import pkg from "./package.json";

// The hub's project card fetches /status.json for its version chip, so the
// published build has to ship one. Writing it here, from the package version,
// means a version bump cannot leave the chip on an older number.
const statusJson = (): Plugin => ({
  name: "status-json",
  generateBundle() {
    this.emitFile({
      type: "asset",
      fileName: "status.json",
      source: `${JSON.stringify(
        {
          name: "SokeriID",
          title: "SokeriID",
          url: "https://erdalbirinci.github.io/SokeriID/",
          version: pkg.version,
        },
        null,
        2,
      )}\n`,
    });
  },
});

export default defineConfig({
  plugins: [react(), statusJson()],
  server: {
    host: "127.0.0.1",
    port: 5173,
  },
});
