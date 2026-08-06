import { defineConfig } from "vitest/config";
import path from "node:path";

// Vitest config for contractor-marketplace.
//
// We only run pure-function tests here: M-Pesa helpers, zod schemas, and
// the middleware role-redirect logic (with `auth` mocked). DB-backed
// route tests need Postgres + a fixture script and are out of scope.
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      // `server-only` is a sentinel package that Next.js replaces with a
      // build-time error if it lands in a client bundle. In a Node-only
      // test runner we stub it as a no-op so importing mpesa.ts works.
      "server-only": path.resolve(__dirname, "./vitest-shims/server-only.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    globals: false,
  },
});