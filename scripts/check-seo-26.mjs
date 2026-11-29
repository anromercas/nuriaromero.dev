// NRD-387: every body image of every blog post (drafts included) has alt text,
// is a local file that exists and weighs at most 100 KB. Reads source Markdown,
// never dist/, so it runs before a build. Usage:
//   node scripts/check-seo-26.mjs [--root <dir>] [src/content/blog/<slug>.md ...]
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bodyImageFailures } from "./lib/blog-body-images.mjs";

const args = process.argv.slice(2);
let root = fileURLToPath(new URL("../", import.meta.url));
const files = [];
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === "--root") root = path.resolve(args[(i += 1)] ?? ".");
  else files.push(args[i]);
}

if (!files.length) {
  try {
    for (const name of readdirSync(path.join(root, "src/content/blog")).sort())
      if (name.endsWith(".md")) files.push(`src/content/blog/${name}`);
  } catch {
    console.error("check-seo-26: src/content/blog is missing");
    process.exit(1);
  }
}

const posts = [];
for (const file of files) {
  try {
    posts.push({ file, text: readFileSync(path.join(root, file), "utf8") });
  } catch {
    console.error(`check-seo-26: ${file} cannot be read`);
    process.exit(1);
  }
}

const resolve = (file, src) => {
  const clean = src.split(/[?#]/)[0];
  return clean.startsWith("/")
    ? path.join(root, "public", clean)
    : path.resolve(path.dirname(path.join(root, file)), clean);
};
const fileSize = (target) => {
  try {
    return statSync(target).size;
  } catch {
    return undefined;
  }
};

const { failures, images } = bodyImageFailures({ posts, resolve, fileSize });
if (failures.length) {
  for (const f of failures) console.error(`check-seo-26: ${f}`);
  process.exit(1);
}
console.log(
  `check-seo-26: ${images} body images checked in ${posts.length} posts`,
);
