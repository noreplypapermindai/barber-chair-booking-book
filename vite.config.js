import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const [ownerName, repoName] = (process.env.GITHUB_REPOSITORY ?? "").split("/");
const isUserSite = Boolean(
  ownerName && repoName && repoName.toLowerCase() === `${ownerName.toLowerCase()}.github.io`,
);
const fallbackBase = repoName && !isUserSite ? `/${repoName}/` : "/";
const rawBase = process.env.VITE_BASE_PATH || fallbackBase;
const base = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;
const pathSegmentsToKeep = base === "/" ? 0 : base.split("/").filter(Boolean).length;

// Aligns GitHub Pages 404.html subpath redirect with the resolved Vite base.
function ghPagesSpaFallback() {
  return {
    name: "gh-pages-spa-fallback",
    closeBundle() {
      const target = path.resolve(__dirname, "dist", "404.html");
      if (!fs.existsSync(target)) return;
      const html = fs.readFileSync(target, "utf8");
      fs.writeFileSync(
        target,
        html.replace(
          /var pathSegmentsToKeep = \d+;/,
          `var pathSegmentsToKeep = ${pathSegmentsToKeep};`,
        ),
      );
    },
  };
}

export default defineConfig({
  base,
  plugins: [react(), tailwindcss(), ghPagesSpaFallback()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: "0.0.0.0",
    port: 3000,
    allowedHosts: true,
  },
});
