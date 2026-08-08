import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { defineConfig } from "vite";

const root = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: "./",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        "g-294c87": resolve(root, "g-294c87/index.html"),
        "g-623d1c": resolve(root, "g-623d1c/index.html"),
        "g-ae41cf": resolve(root, "g-ae41cf/index.html"),
        "g-bc406a": resolve(root, "g-bc406a/index.html"),
        "g-d79db1": resolve(root, "g-d79db1/index.html"),
      },
    },
  },
  publicDir: "public",
});
