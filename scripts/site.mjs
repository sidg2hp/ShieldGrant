import { build } from "esbuild";
import fs from "node:fs";
fs.mkdirSync("docs", { recursive: true });
for (const [font, name] of [["dm-sans", "DMSans"], ["newsreader", "Newsreader"]]) {
  const license = fs.readFileSync(`node_modules/@fontsource-variable/${font}/LICENSE`, "utf8");
  fs.writeFileSync(`docs/${name}-license.txt`, license.replace(/[ \t]+$/gm, ""));
}
fs.copyFileSync("showcase/badge.svg", "docs/badge.svg");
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
