// Lite 02: fails the build when what a phone downloads before the first screen grows past the budget.
// "Initial" = the entry script, every module it preloads (from dist/index.html) and the stylesheets.
// Lazy chunks (the scene, the editors, the simulator apps) are listed too but don't count.
import { readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";

/**
 * Kilobytes after gzip. The Lite doc proposed 150 KB of JavaScript; the first build showed that
 * the code shared with the studio alone needs more: react-dom about 60 KB, zod (the data schemas,
 * types/story.ts) about 25 KB, Firebase Auth about 32 KB. 200 KB is what Lite can hold without
 * changing the studio; see the Lite 02 ticket for what would bring it down further.
 */
export const BUDGET = { js: 200, css: 25 };

const dist = new URL("../dist/", import.meta.url).pathname;
const html = readFileSync(join(dist, "index.html"), "utf8");
const kb = (bytes) => bytes / 1024;
const gz = (file) => gzipSync(readFileSync(join(dist, file)), { level: 9 }).length;

const initialJs = new Set([...html.matchAll(/<(?:script[^>]*src|link[^>]*rel="modulepreload"[^>]*href)="\/([^"]+\.js)"/g)].map((m) => m[1]));
const initialCss = new Set([...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="\/([^"]+\.css)"/g)].map((m) => m[1]));

const rows = readdirSync(join(dist, "assets"))
  .filter((f) => f.endsWith(".js") || f.endsWith(".css"))
  .map((f) => {
    const file = `assets/${f}`;
    return { file, size: gz(file), initial: initialJs.has(file) || initialCss.has(file) };
  })
  .sort((a, b) => Number(b.initial) - Number(a.initial) || b.size - a.size);

const total = (ext) => kb(rows.filter((r) => r.initial && r.file.endsWith(ext)).reduce((s, r) => s + r.size, 0));
const js = total(".js");
const css = total(".css");

console.log("\nUkuran setelah gzip (KB)");
for (const r of rows) console.log(`${kb(r.size).toFixed(1).padStart(8)}  ${r.initial ? "awal " : "lazy "} ${r.file}`);
console.log(`\nJS awal  ${js.toFixed(1)} / ${BUDGET.js} KB`);
console.log(`CSS awal ${css.toFixed(1)} / ${BUDGET.css} KB\n`);

const over = [js > BUDGET.js && `JS awal ${js.toFixed(1)} KB > ${BUDGET.js} KB`, css > BUDGET.css && `CSS awal ${css.toFixed(1)} KB > ${BUDGET.css} KB`].filter(Boolean);
if (over.length) {
  console.error(`Anggaran ukuran terlampaui: ${over.join(", ")}. Lihat kolom "awal" di atas.`);
  process.exit(1);
}
