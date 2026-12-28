import { build } from "esbuild";
import fs from "node:fs";
fs.mkdirSync("docs", { recursive: true });
fs.copyFileSync("app/icon.svg", "docs/icon.svg");
fs.copyFileSync("showcase/index.html", "docs/index.html");
fs.writeFileSync("docs/.nojekyll", "");
await build({
  entryPoints: ["showcase/main.jsx"],
  outdir: "docs",
  bundle: true,
  minify: true,
  format: "esm",
  jsx: "automatic",
  target: "es2022",
  define: { "process.env.NODE_ENV": '"production"', global: "globalThis" },
  loader: { ".woff2": "file" },
  legalComments: "external",
});
