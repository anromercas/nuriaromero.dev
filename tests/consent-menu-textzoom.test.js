import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (p) => readFile(new URL(p, import.meta.url), "utf8");
const consent = await read("../src/components/AnalyticsConsent.astro");
const header = await read("../src/components/Header.astro");
const whatsapp = await read("../src/components/WhatsAppButton.astro");

const zOf = (src, id) => {
  const tag = src.match(new RegExp(`id="${id}"[\\s\\S]*?class="([^"]*)"`))?.[1];
  assert.ok(tag, `no element #${id}`);
  const z = tag.match(/(?:^|\s)z-\[(\d+)\]/)?.[1];
  assert.ok(z, `#${id} has no arbitrary z-[n] class`);
  return Number(z);
};

// Body of the text-zoom block: from its opening to the next top-level @media or style end.
const zoomBlock = consent.match(
  /@media \(max-width: 19em\) \{([\s\S]*?)\n  \}\s*(?=\n|<\/style>)/,
)?.[1];

test("NRD-618 AC1: the mobile menu and its overlay sit above the consent panel", () => {
  const panelZ = Number(
    consent.match(/\.consent-panel \{[^}]*z-index: (\d+)/)?.[1],
  );
  assert.ok(panelZ, "consent panel has a z-index");
  const overlay = zOf(header, "mobile-menu-overlay");
  const menu = zOf(header, "mobile-menu");
  assert.ok(overlay > panelZ, "overlay above the consent panel");
  assert.ok(menu > overlay, "menu above its overlay");
});

test("NRD-618 AC5/AC6: the consent notice keeps its own 19em text-zoom block", () => {
  assert.ok(zoomBlock, "no @media (max-width: 19em) block");
  // Nothing about the 100 % layout (NRD-71, NRD-305, NRD-307, NRD-316) leaks out of the block.
  assert.match(consent, /@media \(max-width: 600px\)/);
});

// Tailwind drops max-[..]/min-[..] variants whose unit differs from its px screens (NRD-631).
test("NRD-631 NRD-618 AC5: no source file uses a max-[..] or min-[..] variant with a non-px unit", async () => {
  const { readdir } = await import("node:fs/promises");
  const root = new URL("../src/", import.meta.url);
  const files = (await readdir(root, { recursive: true })).filter((f) =>
    /\.(astro|tsx?|jsx?|mdx?|html)$/.test(f),
  );
  const bad = [];
  for (const f of files) {
    const src = await readFile(new URL(f, root), "utf8");
    for (const m of src.matchAll(/(?:max|min)-\[([^\]]+)\]:/g))
      if (!/^\d+(\.\d+)?px$/.test(m[1])) bad.push(`${f}: ${m[0]}`);
  }
  assert.deepEqual(bad, []);
});

test("NRD-618 AC4: the panel text and options are unchanged", () => {
  assert.match(consent, /Tu privacidad importa/);
  for (const label of ["Aceptar", "Rechazar", "Guardar preferencias"]) {
    assert.ok(consent.includes(`>${label}</button>`));
  }
});
