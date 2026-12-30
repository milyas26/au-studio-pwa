import { cpSync, createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { extname, join, normalize } from "node:path";
import { fileURLToPath, URL } from "node:url";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const TYPES: Record<string, string> = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

/**
 * The demo story's photos are served by the studio from `public/demo` and saved in projects as
 * `/demo/...` paths. Lite serves the same files from there (dev) and copies them (build).
 */
function studioDemoPhotos(): Plugin {
  const dir = here("../app/public/demo");
  return {
    name: "studio-demo-photos",
    configureServer(server) {
      server.middlewares.use("/demo", (req, res, next) => {
        const file = normalize(join(dir, decodeURIComponent((req.url ?? "/").split("?")[0])));
        if (!file.startsWith(dir) || !existsSync(file) || !statSync(file).isFile()) return next();
        res.setHeader("Content-Type", TYPES[extname(file).toLowerCase()] ?? "application/octet-stream");
        createReadStream(file).pipe(res);
      });
    },
    writeBundle(options) {
      if (options.dir) cpSync(dir, join(options.dir, "demo"), { recursive: true });
    },
  };
}

/**
 * dist/sw.js (Lite 20): sw/sw.js with this build's file lists. The shell is everything except the
 * simulator (its apps, the Lihat screen): those are cached when first used, so installing doesn't
 * download every app on a phone's data plan.
 */
function liteServiceWorker(): Plugin {
  return {
    name: "lite-sw",
    apply: "build",
    enforce: "post",
    generateBundle(_options, bundle) {
      const files = Object.values(bundle).filter((f) => f.fileName.startsWith("assets/") && !f.fileName.endsWith(".map"));
      const known = files.map((f) => `/${f.fileName}`).sort();
      const simulator = (f: (typeof files)[number]) => f.type === "chunk" && f.moduleIds.some((id) => id.includes("/features/simulator/"));
      const shell = files.filter((f) => !simulator(f) && (f.type === "chunk" || f.fileName.endsWith(".css")) && !f.fileName.includes("App-"));
      const precache = ["/index.html", "/desktop-redirect.js", "/theme.js", "/recover.js", "/manifest.webmanifest", "/icon-192.png", "/logomark.png", ...shell.map((f) => `/${f.fileName}`).sort()];
      const template = readFileSync(here("./sw/sw.js"), "utf8");
      // A new build or a changed worker: a new shell cache, and phones are offered the update.
      const version = createHash("sha256").update(known.join("\n")).update(template).digest("hex").slice(0, 12);
      const source = template
        .replace("__VERSION__", version)
        .replace("__PRECACHE__", JSON.stringify(precache))
        .replace("__KNOWN__", JSON.stringify(known));
      this.emitFile({ type: "asset", fileName: "sw.js", source });
    },
  };
}

/**
 * Studio modules replaced by a phone version, by their real path. An alias would only catch
 * `@/lib/firebase`; the studio also imports some of them relatively (lib/api.ts: `./firebase`),
 * and a second copy of Firebase Auth would sign in on one instance and send requests from the other.
 */
const OVERRIDES: Record<string, string> = {
  [here("../app/src/lib/firebase.ts")]: here("./src/platform/firebase.ts"),
};

function studioOverrides(): Plugin {
  return {
    name: "studio-overrides",
    enforce: "pre",
    async resolveId(source, importer, options) {
      if (!importer) return null;
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      const swap = resolved && OVERRIDES[resolved.id.split("?")[0]];
      return swap ? { ...resolved, id: swap } : null;
    },
  };
}

/**
 * AU Studio Lite. The studio's code (../app/src) is imported as it is through `@/`, so the
 * phone and the desktop share one data model, one store and one sync engine. Lite's own
 * code lives in `src/` (`~/`). A few studio modules are swapped for phone versions below.
 */
export default defineConfig({
  plugins: [studioOverrides(), react(), tailwindcss(), studioDemoPhotos(), liteServiceWorker()],
  define: {
    // Same meaning as in the studio: shots cached in the browser belong to one build.
    __SHOT_CACHE_VERSION__: JSON.stringify(Date.now().toString(36)),
  },
  resolve: {
    alias: [
      { find: /^@\//, replacement: `${here("../app/src")}/` },
      { find: /^~\//, replacement: `${here("./src")}/` },
    ],
    // The studio's files import these too: one copy, from this project, or React and the stores split in two.
    dedupe: [
      "react",
      "react-dom",
      "zustand",
      "immer",
      "sonner",
      "firebase",
      "idb-keyval",
      "zod",
      "nanoid",
      "lucide-react",
      "html-to-image",
      "clsx",
      "tailwind-merge",
      "fflate",
    ],
  },
  server: {
    port: 3200,
    host: true,
    // The local API only allows the studio's origin: go through this server instead (same origin).
    proxy: {
      "/api": { target: "http://localhost:3002", changeOrigin: true, rewrite: (p) => p.replace(/^\/api/, "") },
    },
    fs: { allow: [here(".."), here("../app")] },
  },
  build: {
    outDir: "dist",
    rolldownOptions: {
      output: {
        advancedChunks: {
          groups: [
            { name: "react", test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: "firebase", test: /node_modules[\\/](firebase|@firebase)[\\/]/ },
            // Only the libraries the first screen needs. Packages used by lazy code alone (tailwind-merge for the
            // simulator, the icons of the editors) stay with that code instead of growing the first download.
            { name: "vendor", test: /node_modules[\\/](zod|immer|zustand|sonner|idb-keyval|nanoid|clsx)[\\/]/ },
          ],
        },
      },
    },
  },
  preview: { port: 3201 },
});
