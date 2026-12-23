// Test helper (NRD-660): the text of one requirement of an OpenSpec
// capability, read the way a spec is read while a change is in flight: from an
// active change that has the capability, else from the current spec, never
// from openspec/changes/archive/.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

/** Text of `### Requirement: <heading>` up to the next requirement, or null. */
export function requirementText(root, capability, heading) {
  const changes = path.join(root, "openspec/changes");
  const active = existsSync(changes)
    ? readdirSync(changes, { withFileTypes: true })
        .filter((d) => d.isDirectory() && d.name !== "archive")
        .map((d) => path.join(changes, d.name, "specs", capability, "spec.md"))
    : [];
  const current = path.join(root, "openspec/specs", capability, "spec.md");
  for (const file of [...active, current]) {
    if (!existsSync(file)) continue;
    const section = readFileSync(file, "utf8")
      .split(/^### Requirement: /m)
      .slice(1)
      .find((s) => s.split("\n", 1)[0].trim() === heading);
    if (section !== undefined) return section;
  }
  return null;
}
