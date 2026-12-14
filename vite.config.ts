import { defineConfig } from "@lovable.dev/vite-tanstack-config";

type RollupConfig = { output?: { codeSplitting?: boolean } } | undefined;

const nitro = {
  hooks: {
    "rollup:before"(_nitro: unknown, config: RollupConfig) {
      if (config?.output) {
        config.output.codeSplitting = false;
      }
    },
  },
} as unknown as NonNullable<Parameters<typeof defineConfig>[0]>["nitro"];

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  nitro,
});
