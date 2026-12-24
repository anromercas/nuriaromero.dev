import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { withChromePage, chromeAvailable } from "./helpers/chrome-page.mjs";
import {
  paintedFonts,
  isSiteFont,
  fontNames,
} from "./helpers/painted-fonts.mjs";

// NRD-715 / NRD-708: which font Chrome really painted a text with.
const skip =
  !chromeAvailable() && process.env.CI !== "true" ? "needs Chrome" : false;

const PAGE = `<!doctype html><html><body>
<p id="mono" style="font-family: monospace">Reserva una sesión</p>
<p id="empty"></p>
</body></html>`;

async function withPage(fn) {
  const dir = await mkdtemp(path.join(tmpdir(), "nrd-painted-fonts-"));
  try {
    await writeFile(path.join(dir, "index.html"), PAGE);
    await withChromePage(dir, async (page) => {
      await page.open("/", { width: 800, height: 600, fontPx: 16 });
      await fn(page);
    });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

test(
  "NRD-715 painted-fonts: a monospace paragraph paints glyphs with no site font",
  { skip },
  async () => {
    await withPage(async ({ send }) => {
      const fonts = await paintedFonts(send, "#mono");
      assert.ok(fonts.length >= 1, "at least one painted font");
      for (const f of fonts) {
        assert.ok(f.glyphs > 0, JSON.stringify(f));
        assert.equal(isSiteFont(f), false, JSON.stringify(f));
      }
      assert.ok(fontNames(fonts).length > 0);
    });
  },
);

test(
  "NRD-715 painted-fonts: an empty paragraph and a missing selector throw naming the selector",
  { skip },
  async () => {
    await withPage(async ({ send }) => {
      await assert.rejects(paintedFonts(send, "#empty"), /#empty/);
      await assert.rejects(paintedFonts(send, "#nope"), /#nope/);
    });
  },
);

test("NRD-715 painted-fonts: isSiteFont needs a custom Onest and fontNames joins the families", () => {
  const onest = {
    family: "Onest",
    postScript: "Onest",
    custom: true,
    glyphs: 3,
  };
  assert.equal(isSiteFont(onest), true);
  assert.equal(isSiteFont({ ...onest, custom: false }), false);
  assert.equal(isSiteFont({ ...onest, family: "Arial" }), false);
  assert.equal(
    fontNames([
      onest,
      { family: "Arial", postScript: "ArialMT", custom: false, glyphs: 1 },
    ]),
    "Onest, Arial",
  );
});
