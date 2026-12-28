import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

/** Menulis daftar semua berkas hasil build ke sw.js, supaya semuanya tersimpan sejak kunjungan pertama. */
function offlineFiles() {
  let folder;
  return {
    name: "offline-files",
    apply: "build",
    configResolved: (config) => { folder = join(config.root, config.build.outDir); },
    closeBundle() {
      const files = readdirSync(folder, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && !/^(sw\.js|.*\.txt)$/.test(entry.name))
        .map((entry) => join(entry.parentPath, entry.name).slice(folder.length + 1).replaceAll("\\", "/"))
        .sort();
      const hash = createHash("sha256");
      files.forEach((file) => hash.update(file).update(readFileSync(join(folder, file))));
      const list = ["./", ...files.filter((file) => file !== "index.html")];
      const worker = readFileSync(join(folder, "sw.js"), "utf8")
        .replace('const VERSION = "dev";', `const VERSION = "${hash.digest("hex").slice(0, 10)}";`)
        .replace("const FILES = [];", `const FILES = ${JSON.stringify(list)};`);
      writeFileSync(join(folder, "sw.js"), worker);
    },
  };
}

export default defineConfig({
  // Alamat relatif, supaya bisa dibuka di GitHub Pages maupun di laptop.
  base: "./",
  plugins: [react(), offlineFiles()],
  test: { include: ["tests/logic/**/*.test.js"] },
});
