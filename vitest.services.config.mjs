import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { defineConfig } from "vitest/config";

config({ path: [".env.local", ".env"], quiet: true });

// Live checks against the real Neon services. Run by hand: npm run test:services
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(new URL("./tests/services/empty.js", import.meta.url)),
    },
  },
  test: { include: ["tests/services/**/*.test.js"], testTimeout: 60000, hookTimeout: 40000, server: { deps: { inline: [/@neon\/auth/] } } },
});
