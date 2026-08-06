// Standalone builds omit next/static/ and public/ from their output dir
// (.next/standalone). The server at .next/standalone/server.js happily
// renders pages, but every JS chunk / CSS file / public asset 404s,
// which silently breaks the UI (no hydration, no styles, no Google
// button). The official Next.js docs tell you to copy these in by hand;
// this script automates that step so `npm run build` is a one-shot.
//
// Run after `next build` (wired into the `build` script in package.json).

import { cp, mkdir, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const standalone = path.join(root, ".next", "standalone");
const staticSrc = path.join(root, ".next", "static");
const staticDst = path.join(standalone, ".next", "static");
const publicSrc = path.join(root, "public");
const publicDst = path.join(standalone, "public");

async function copyDir(src, dst) {
  if (!existsSync(src)) {
    console.log(`[copy-standalone-assets] skipping ${src} (does not exist)`);
    return;
  }
  await mkdir(dst, { recursive: true });
  await cp(src, dst, { recursive: true });
  const s = await stat(src);
  console.log(`[copy-standalone-assets] copied ${src} -> ${dst} (${s.size} bytes)`);
}

await copyDir(staticSrc, staticDst);
await copyDir(publicSrc, publicDst);

console.log("[copy-standalone-assets] done");
