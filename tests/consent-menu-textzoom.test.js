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

test("NRD-618 AC5/AC6: text-zoom rules apply only under a 19em width (em follows browser text size)", () => {
  assert.ok(zoomBlock, "no @media (max-width: 19em) block");
  // Nothing about the 100 % layout (NRD-71, NRD-305, NRD-307, NRD-316) leaks out of the block.
  assert.match(consent, /@media \(max-width: 600px\)/);
});

test("NRD-618 AC6: with the text enlarged only the text scrolls, the Aceptar/Rechazar row stays fixed and equal", () => {
  assert.ok(zoomBlock);
  assert.match(zoomBlock, /\.consent-panel \{[^}]*flex-direction: column/);
  assert.match(zoomBlock, /\.consent-panel \{[^}]*flex-wrap: nowrap/);
  assert.match(
    zoomBlock,
    /\.consent-panel > div:first-child \{[^}]*overflow-y: auto/,
  );
  assert.match(
    zoomBlock,
    /\.consent-panel > div:first-child \{[^}]*min-height: 0/,
  );
  assert.match(
    zoomBlock,
    /\.consent-actions \{[^}]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/,
  );
  assert.match(zoomBlock, /\.consent-actions button \{[^}]*min-height: 44px/);
});

test("NRD-618 AC6: with Configurar open the whole panel scrolls as before", () => {
  assert.ok(zoomBlock);
  assert.match(
    zoomBlock,
    /:has\(#consent-customize\[aria-expanded="true"\]\)[^{]*\{[^}]*overflow-y: auto/,
  );
});

test("NRD-618 AC5: the WhatsApp button is a 56 px icon with the text enlarged", () => {
  assert.match(whatsapp, /max-\[19em\]:size-\[56px\]/);
  assert.match(
    whatsapp,
    /max-\[19em\]:bottom-\[calc\(var\(--consent-offset,0px\)\+8px\)\]/,
  );
  assert.match(whatsapp, /max-\[19em\]:size-\[28px\]/);
});

test("NRD-618 AC4: the panel text and options are unchanged", () => {
  assert.match(consent, /Tu privacidad importa/);
  for (const label of ["Aceptar", "Rechazar", "Guardar preferencias"]) {
    assert.ok(consent.includes(`>${label}</button>`));
  }
});
