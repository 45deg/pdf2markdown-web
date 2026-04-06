import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts", "src/cli.ts"],
  format: ["cjs", "esm"],
  clean: true,
  dts: true,
  sourcemap: true,
  target: "es2020",
  splitting: false,
  tsconfig: "./tsconfig.json",
});
