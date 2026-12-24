import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Alamat relatif, supaya bisa dibuka di GitHub Pages maupun di laptop.
  base: "./",
  plugins: [react()],
  test: { include: ["tests/logic/**/*.test.js"] },
});
