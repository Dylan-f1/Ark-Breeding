import { defineConfig } from "vitest/config";

// Own config: vite.config.ts loads the React Router plugin, which a unit test does not need.
// The species catalog is imported by some tests (a few seconds): same 30 s margin as packages/core.
export default defineConfig({ test: { include: ["app/**/*.test.ts"], testTimeout: 30_000 } });
