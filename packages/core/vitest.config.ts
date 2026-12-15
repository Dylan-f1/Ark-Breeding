import { defineConfig } from "vitest/config";

// Several tests run over every species (4 to 5 s alone): the 5 s default fails as soon as the
// machine is busy (build or dev server running alongside).
export default defineConfig({ test: { testTimeout: 30_000 } });
