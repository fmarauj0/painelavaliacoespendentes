
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  nitro: {
    hooks: {
      "rollup:before"(_nitro, config) {
        if (config?.output) {
          config.output.codeSplitting = false;
        }
      },
    },
  },
});
