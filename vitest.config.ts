import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Everything under test is pure logic (data, orbit math, texture maths),
    // so no DOM environment is needed.
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
