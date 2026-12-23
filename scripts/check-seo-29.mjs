// NRD-592: no blog page may leave an ordinary space between a price figure and
// the euro sign in its body text. Reads dist/blog/**/*.html. Usage:
//   node scripts/check-seo-29.mjs [--root <dir>]
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { blogPriceFailures } from "./lib/blog-price-contract.mjs";

const args = process.argv.slice(2);
let root = fileURLToPath(new URL("../", import.meta.url));
for (let i = 0; i < args.length; i += 1)
  if (args[i] === "--root") root = path.resolve(args[(i += 1)] ?? ".");

const blogDir = path.join(root, "dist/blog");
const pages = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith(".html")) pages.push(full);
  }
};
try {
  walk(blogDir);
} catch {
  console.error("check-seo-29: dist/blog is missing; build the site first");
  process.exit(1);
}
if (!pages.length) {
  console.error("check-seo-29: dist/blog holds no HTML page");
  process.exit(1);
}

let failed = false;
for (const file of pages.sort()) {
  const rel = path.relative(root, file);
  for (const price of blogPriceFailures(readFileSync(file, "utf8"))) {
    console.error(`check-seo-29: ${rel} has "${price}" with an ordinary space`);
    failed = true;
  }
}
if (failed) process.exit(1);
console.log(`check-seo-29: ${pages.length} blog pages, every price joined`);
