import { resolve } from "node:path";
import { defineConfig } from "vite";
import dts from "vite-plugin-dts";

const root = import.meta.dirname;

export default defineConfig(() => ({
  root,
  cacheDir: "../../node_modules/.vite/packages/react",
  plugins: [
    dts({
      entryRoot: "src",
      tsconfigPath: resolve(root, "tsconfig.lib.json"),
      outDirs: "dist",
    }),
  ],
  test: {
    name: "@base-ripple/react",
    watch: false,
    globals: true,
    environment: "node",
    include: ["src/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"],
    reporters: ["default"],
    coverage: {
      reportsDirectory: "./test-output/vitest/coverage",
      provider: "v8" as const,
    },
  },
}));
