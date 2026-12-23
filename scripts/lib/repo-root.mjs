// The repository root, taken from this file's own location so it does not
// depend on the folder a command is launched from.
import path from "node:path";
import { fileURLToPath } from "node:url";

export const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);

/**
 * Name of `file` for a human: relative to `root` when inside it, else the file
 * itself, always with `/`. `api` is the `path` flavour (tests pass `win32`).
 */
export function repoPath(file, root = REPO_ROOT, api = path) {
  const rel = api.relative(root, file);
  const outside =
    rel === ".." || rel.startsWith(`..${api.sep}`) || api.isAbsolute(rel);
  return (outside ? file : rel).split(api.sep).join("/");
}
