import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { withChromePage, chromeAvailable } from "./helpers/chrome-page.mjs";
import { isolatedBuild } from "./helpers/isolated-build.mjs";

// NRD-781: the project buttons name in Spanish the site (or code) they open and
// wrap their text instead of widening the page.
const dist = new URL("../dist", import.meta.url).pathname;
const ready = existsSync(`${dist}/index.html`) && chromeAvailable();
const skip =
  !ready && process.env.CI !== "true"
    ? "needs a built dist/ (pnpm build) and Chrome"
    : false;
const opts = { skip };

const NOTICE = "(se abre en una pestaña nueva)";
const PAGES = [
  "/",
  "/seo-local-sevilla/",
  "/diseno-web-sevilla/",
  "/tienda-online-sevilla/",
  "/desarrollo-software-medida/",
  "/portfolio/",
  "/sobre-mi/",
];
const SITES = ["arkadycelebraciones.es", "adfsevilla.com"];
const VISIT = SITES.map((s) => `Visitar ${s}`);
const CODE = SITES.map((s) => `Ver el código de ${s}`);

async function axName({ send }, selector) {
  const { root } = await send("DOM.getDocument", { depth: 0 });
  const { nodeId } = await send("DOM.querySelector", {
    nodeId: root.nodeId,
    selector,
  });
  assert.ok(nodeId, `no element for ${selector}`);
  const { nodes } = await send("Accessibility.getPartialAXTree", {
    nodeId,
    fetchRelatives: false,
  });
  return nodes[0].name?.value ?? "";
}

// Marks the project buttons and returns their visible text (no .sr-only) and host.
const markButtons = `(() => {
  document.querySelectorAll("[data-nrd781]").forEach((a) => a.removeAttribute("data-nrd781"));
  const out = [];
  for (const a of document.querySelectorAll('main article.group a[target="_blank"], main article.ink-project a[target="_blank"]')) {
    a.setAttribute("data-nrd781", String(out.length));
    const clone = a.cloneNode(true);
    clone.querySelectorAll(".sr-only").forEach((e) => e.remove());
    out.push({
      text: clone.textContent.replace(/\\s+/g, " ").trim(),
      host: new URL(a.href).hostname.replace(/^www\\./, ""),
    });
  }
  return out;
})()`;

async function projectButtons(page) {
  const found = await page.evaluate(markButtons);
  for (let i = 0; i < found.length; i++)
    found[i].name = await axName(page, `a[data-nrd781="${i}"]`);
  return found;
}

// Per button: does the page scroll sideways, is the button in the viewport and
// is every line box of its visible text inside the button.
const measureButtons = `(() => {
  const vw = document.documentElement.clientWidth;
  const out = { scrollWidth: document.documentElement.scrollWidth, vw, buttons: [] };
  for (const a of document.querySelectorAll('main article.group a[target="_blank"], main article.ink-project a[target="_blank"]')) {
    const text = a.textContent.replace(/\\s+/g, " ").trim();
    if (!/^(Visitar|Ver el código de) /.test(text)) continue;
    const box = a.getBoundingClientRect();
    const range = document.createRange();
    const walker = document.createTreeWalker(a, NodeFilter.SHOW_TEXT);
    const rects = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n.parentElement.closest(".sr-only") || !n.textContent.trim()) continue;
      range.selectNodeContents(n);
      rects.push(...range.getClientRects());
    }
    const eps = 0.5;
    out.buttons.push({
      text,
      inViewport: box.left >= -eps && box.right <= vw + eps,
      textInside:
        rects.length > 0 &&
        rects.every(
          (r) =>
            r.left >= box.left - eps &&
            r.right <= box.right + eps &&
            r.top >= box.top - eps &&
            r.bottom <= box.bottom + eps,
        ),
    });
  }
  return out;
})()`;

test(
  "NRD-781 AC1 SCpage-template-1: the project buttons read «Visitar <site>» and open the site they name",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async (page) => {
      for (const pathname of PAGES) {
        await page.open(pathname, { width: 1280, height: 800, fontPx: 16 });
        const found = await projectButtons(page);
        assert.deepEqual(
          found.map((b) => b.text),
          VISIT,
          `${pathname}: visible texts`,
        );
        for (const b of found)
          assert.ok(
            b.text.endsWith(b.host),
            `${pathname}: «${b.text}» opens ${b.host}`,
          );
      }
    });
  },
);

test(
  "NRD-781 AC2 SCpage-template-2: each project button has its own accessible name with the notice",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async (page) => {
      for (const pathname of PAGES) {
        await page.open(pathname, { width: 1280, height: 800, fontPx: 16 });
        const found = await projectButtons(page);
        assert.deepEqual(
          found.map((b) => b.name),
          VISIT.map((t) => `${t} ${NOTICE}`),
          `${pathname}: accessible names`,
        );
      }
    });
  },
);

let site;
before(
  async () => {
    if (skip) return;
    const file = "src/components/Projects.astro";
    const source = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    let n = 0;
    const contents = source.replace(
      /(link: "https:\/\/[^"]+\/",)/g,
      (m, link) => {
        n++;
        return `${link}\n    github: "https://github.com/example/project-${n}",`;
      },
    );
    assert.equal(n, 2, "a github value was added to both projects");
    site = await isolatedBuild({ files: [{ path: file, contents }] });
  },
  { timeout: 240_000 },
);
after(async () => {
  await site?.cleanup();
});

test(
  "NRD-781 AC3 SCpage-template-3: the code buttons name the project by its site in both cards",
  opts,
  async () => {
    assert.ok(site, "the isolated build exists");
    await withChromePage(site.dist, async (page) => {
      for (const pathname of ["/", "/portfolio/"]) {
        await page.open(pathname, { width: 1280, height: 800, fontPx: 16 });
        const found = await projectButtons(page);
        const code = found.filter((b) => b.text.startsWith("Ver el código"));
        assert.deepEqual(
          code.map((b) => b.text),
          CODE,
          `${pathname}: code texts`,
        );
        assert.deepEqual(
          code.map((b) => b.name),
          CODE.map((t) => `${t} ${NOTICE}`),
          `${pathname}: code names`,
        );
        assert.ok(
          found.every((b) => !/^(Preview|Code)\b/.test(b.text)),
          `${pathname}: no English label`,
        );
      }
    });
  },
);

async function assertReads(page, pathname, width, label) {
  await page.open(pathname, { width, height: 800, fontPx: 32 });
  const m = await page.evaluate(measureButtons);
  const where = `${label}${pathname} @${width}px`;
  assert.ok(m.buttons.length >= 2, `${where}: found the project buttons`);
  assert.ok(
    m.scrollWidth <= m.vw,
    `${where}: page scrolls sideways (${m.scrollWidth} > ${m.vw})`,
  );
  for (const b of m.buttons) {
    assert.ok(b.inViewport, `${where}: «${b.text}» is outside the viewport`);
    assert.ok(b.textInside, `${where}: «${b.text}» text leaves its button`);
  }
}

test(
  "NRD-781 AC4 SCpage-template-4: with text at 200 % the buttons read whole and the page does not scroll sideways",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    assert.ok(site, "the isolated build exists");
    await withChromePage(dist, async (page) => {
      for (const pathname of PAGES)
        for (const width of [320, 375])
          await assertReads(page, pathname, width, "dist ");
    });
    await withChromePage(site.dist, async (page) => {
      for (const pathname of ["/", "/portfolio/"])
        for (const width of [320, 375])
          await assertReads(page, pathname, width, "with code links ");
    });
  },
);

const readCards = (selector) => `(() => {
  const cards = [...document.querySelectorAll(${JSON.stringify(selector)})];
  return cards.map((c) => ({
    title: c.querySelector("h3").textContent.replace(/\\s+/g, " ").trim(),
    alt: c.querySelector("img").getAttribute("alt"),
    hrefs: [...c.querySelectorAll('a[target="_blank"]')].map((a) => a.href),
  }));
})()`;

test(
  "NRD-781 SCpage-template-5: ink cards on request use hairlines, 0.9rem corners, no shadows and no identical tiles",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async (page) => {
      await page.open("/portfolio/", { width: 1280, height: 900, fontPx: 16 });
      const r = await page.evaluate(`(() => {
        const cards = [...document.querySelectorAll("main article.ink-project")];
        const cs = (e) => getComputedStyle(e);
        return {
          count: cards.length,
          rem: parseFloat(cs(document.documentElement).fontSize),
          legacy: document.querySelectorAll("main article.group").length,
          shotRadius: cards.map((c) => cs(c.querySelector(".ink-shot")).borderTopLeftRadius),
          shadows: cards.flatMap((c) => [c, c.querySelector(".ink-shot"), c.querySelector("img")].map((e) => cs(e).boxShadow)),
          borders: cards.map((c) => cs(c).borderTopWidth + " " + cs(c).borderTopStyle),
          columns: cards.map((c) => cs(c).gridTemplateColumns),
        };
      })()`);
      assert.equal(r.count, 2);
      assert.equal(r.legacy, 0, "no legacy card");
      for (const radius of r.shotRadius)
        assert.equal(parseFloat(radius), r.rem * 0.9);
      for (const s of r.shadows) assert.equal(s, "none");
      for (const b of r.borders) assert.equal(b, "1px solid");
      assert.notEqual(r.columns[0], r.columns[1], "cards are not identical");
    });
  },
);

test(
  "NRD-781 SCpage-template-6: default unchanged keeps the shadowed screenshot, tags with icon and buttons with icon",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async (page) => {
      await page.open("/", { width: 1280, height: 900, fontPx: 16 });
      const r = await page.evaluate(`(() => {
        const cards = [...document.querySelectorAll("main article.group")];
        return {
          count: cards.length,
          ink: document.querySelectorAll("main .ink-project, main .ink-projects").length,
          shadow: cards.map((c) => getComputedStyle(c.querySelector("img").parentElement).boxShadow),
          tagIcons: cards.map((c) => [...c.querySelectorAll("ul li span")].every((s) => s.querySelector("svg"))),
          buttonIcons: cards.map((c) => [...c.querySelectorAll('a[target="_blank"]')].every((a) => a.querySelector("svg"))),
        };
      })()`);
      assert.equal(r.count, 2);
      assert.equal(r.ink, 0, "no ink surface");
      for (const s of r.shadow) assert.notEqual(s, "none");
      assert.deepEqual(r.tagIcons, [true, true]);
      assert.deepEqual(r.buttonIcons, [true, true]);
    });
  },
);

test(
  "NRD-781 SCpage-template-7: both variants show the same titles, alt texts and links",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async (page) => {
      await page.open("/", { width: 1280, height: 900, fontPx: 16 });
      const legacy = await page.evaluate(readCards("main article.group"));
      await page.open("/portfolio/", { width: 1280, height: 900, fontPx: 16 });
      const ink = await page.evaluate(readCards("main article.ink-project"));
      assert.equal(legacy.length, 2);
      assert.deepEqual(ink, legacy);
      for (const c of legacy) assert.equal(c.alt, c.title);
    });
  },
);
