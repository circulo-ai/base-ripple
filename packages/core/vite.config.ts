import { resolve } from "node:path";
import { defineConfig } from "vite";
import dts from "vite-plugin-dts";

const root = import.meta.dirname;

export default defineConfig(() => ({
  root,
  cacheDir: "../../node_modules/.vite/packages/core",
  plugins: [
    dts({
      entryRoot: "src",
      tsconfigPath: resolve(root, "tsconfig.lib.json"),
      outDirs: "dist",
    }),
  ],
  test: {
    name: "@base-ripple/core",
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
  build: {
    lib: {
      entry: resolve(root, "src/index.ts"),
      formats: ["es" as const],
      fileName: "index",
    },
    rolldownOptions: {
      input: {
        index: resolve(root, "src/index.ts"),
        styles: resolve(root, "src/styles.css"),
      },
    },
    cssCodeSplit: true,
    cssMinify: "lightningcss" as const,
  },
}));
