import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const alias = {
  "@": path.resolve(import.meta.dirname, "src"),
  // `server-only` throws outside React Server Components; tests run server code directly.
  "server-only": path.resolve(import.meta.dirname, "tests/stubs/server-only.ts"),
};

export default defineConfig({
  test: {
    projects: [
      {
        plugins: [react()],
        resolve: { alias },
        test: { name: "unit", include: ["tests/unit/**/*.test.{ts,tsx}"], environment: "node" },
      },
      {
        resolve: { alias },
        test: {
          name: "integration",
          include: ["tests/integration/**/*.test.ts"],
          environment: "node",
          testTimeout: 20_000,
          hookTimeout: 40_000,
          env: {
            NEXT_PUBLIC_USE_FIREBASE_EMULATORS: "true",
            NEXT_PUBLIC_FIREBASE_PROJECT_ID: "demo-stillgrove-test",
            NEXT_PUBLIC_FIREBASE_API_KEY: "demo-api-key",
            NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: "demo-stillgrove-test.appspot.com",
            FIREBASE_ADMIN_PROJECT_ID: "demo-stillgrove-test",
          },
        },
      },
    ],
  },
});
