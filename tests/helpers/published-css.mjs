// Checks of the CSS a built page really loads, measured in Chrome.
import { readdir } from "node:fs/promises";
import path from "node:path";

// Decides whether the browser tests run: a missing build or Chrome skips them
// with a reason on a local run and fails them in CI (`ready` is asserted).
export function buildGate({ built, chrome, ci }) {
  const ready = Boolean(built && chrome);
  return {
    ready,
    skip: !ready && !ci ? "needs a built dist/ (pnpm build) and Chrome" : false,
  };
}

// Every .html file of dist/ as the route that serves it, sorted.
export async function builtRoutes(distDir) {
  const out = [];
  const walk = async (dir) => {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) await walk(full);
      else if (e.name.endsWith(".html")) {
        const rel = path.relative(distDir, full).split(path.sep).join("/");
        out.push(
          rel === "index.html"
            ? "/"
            : rel.endsWith("/index.html")
              ? `/${rel.slice(0, -"index.html".length)}`
              : `/${rel}`,
        );
      }
    }
  };
  await walk(distDir);
  return out.sort();
}

const NO_PAGE = "no built page to check";
const HEADER_RULE = "header rule from 768 px and below 1024 px";
const BYLINE_RULE = "process byline links";
const TABLE_RULE = "table scroll hint";

// Routes whose served HTML has an element matching selector. The HTML is
// fetched through the page, so a rewrite of the served build applies to it.
export async function pagesWith(page, routes, selector) {
  await page.open("/", { width: 1280, height: 800, fontPx: 16 });
  return page.evaluate(`(async () => {
    const out = [];
    for (const route of ${JSON.stringify(routes)}) {
      const res = await fetch(route);
      if (!res.ok) continue;
      const doc = new DOMParser().parseFromString(await res.text(), "text/html");
      if (doc.querySelector(${JSON.stringify(selector)})) out.push(route);
    }
    return out;
  })()`);
}

// Header probes: [frame width in CSS px, root font px, expected state].
// Chrome windows take whole pixels, so the half-pixel widths are measured in
// an iframe with CSS zoom 2, whose viewport really is 1023.5 px wide. At a
// 20 px root font the header content box is (width - 10) / 20 rem (it has
// 0.25rem of padding per side in this band): 870 px is 43.0rem and 874 px is
// 43.2rem, either side of the 43.1rem condition of the rule.
const HEADER_PROBES = [
  [767.5, 16, "menu button"],
  [768, 16, "menu"],
  [1023, 16, "menu"],
  [1023.5, 16, "menu"],
  [1024, 16, "menu"],
  [870, 20, "menu button"],
  [874, 20, "menu"],
];

export async function checkHeaderBand(page, routes) {
  const pages = await pagesWith(page, routes, "header.site-header");
  if (!pages.length) return { pages, findings: [`${HEADER_RULE}: ${NO_PAGE}`] };
  const findings = [];
  await page.open("/", { width: 2300, height: 900, fontPx: 16 });
  for (const route of pages) {
    const rows = await page.evaluate(`(async () => {
      const frames = [];
      const raf = (w) => new Promise((r) => w.requestAnimationFrame(() => w.requestAnimationFrame(r)));
      const f = document.createElement("iframe");
      f.style.cssText = "position:fixed;top:0;left:0;border:0;height:600px;zoom:2";
      f.style.width = "1280px";
      document.body.append(f);
      await new Promise((r) => { f.onload = r; f.src = ${JSON.stringify(route)}; });
      const w = f.contentWindow;
      await w.document.fonts.ready;
      const display = (sel) => {
        const el = w.document.querySelector(sel);
        return el ? w.getComputedStyle(el).display : "missing";
      };
      for (const [width, rootPx] of ${JSON.stringify(HEADER_PROBES.map((p) => [p[0], p[1]]))}) {
        f.style.width = width + "px";
        w.document.documentElement.style.fontSize = rootPx + "px";
        // A classic scrollbar (headless Chrome on Linux) takes 15 px off the
        // layout width and shifts the 43.1rem container threshold; none of
        // the probes may depend on it.
        w.document.documentElement.style.scrollbarWidth = "none";
        await raf(w);
        frames.push({
          width,
          exact: w.matchMedia("(width: " + width + "px)").matches,
          layout: w.document.documentElement.clientWidth,
          nav: display(".header-desktop-nav"),
          cta: display("nav .header-bar-cta"),
          button: display("#mobile-menu-btn"),
        });
      }
      f.remove();
      return frames;
    })()`);
    rows.forEach((row, i) => {
      const [width, rootPx, want] = HEADER_PROBES[i];
      const where = `${route} at ${width} px (root font ${rootPx} px)`;
      if (!row.exact) {
        findings.push(
          `${HEADER_RULE}: ${where}: the frame does not have that width`,
        );
        return;
      }
      if (row.layout !== Math.floor(width)) {
        findings.push(
          `${HEADER_RULE}: ${where}: a scrollbar takes layout width (${row.layout} px of ${width} px)`,
        );
        return;
      }
      const desktop = want === "menu";
      if ((row.nav !== "none") !== desktop)
        findings.push(
          `${HEADER_RULE}: ${where}: the menu is ${row.nav}, expected ${desktop ? "shown" : "hidden"}`,
        );
      if ((row.cta !== "none") !== desktop)
        findings.push(
          `${HEADER_RULE}: ${where}: Reservar is ${row.cta}, expected ${desktop ? "shown" : "hidden"}`,
        );
      if ((row.button === "none") !== desktop)
        findings.push(
          `${HEADER_RULE}: ${where}: the menu button is ${row.button}, expected ${desktop ? "hidden" : "shown"}`,
        );
    });
  }
  return { pages, findings };
}

// Computed values of every property of the nth byline link.
const snapshotLink = (index) => `(async () => {
  const link = document.querySelectorAll(".byline a")[${index}];
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const cs = getComputedStyle(link);
  return Object.fromEntries([...cs].map((p) => [p, cs.getPropertyValue(p)]));
})()`;

// Hover is forced on the link and on its byline (no real pointer, which the
// consent notice could cover). Every computed property is compared at rest
// and on hover: it may only differ when it was the link colour before and is
// the link colour after (`color` itself and what follows `currentcolor`).
export async function checkBylineHover(page, routes) {
  const pages = await pagesWith(page, routes, ".byline a");
  if (!pages.length) return { pages, findings: [`${BYLINE_RULE}: ${NO_PAGE}`] };
  const findings = [];
  await page.send("DOM.enable");
  await page.send("CSS.enable");
  for (const route of pages) {
    await page.open(route, { width: 1280, height: 900, fontPx: 16 });
    const { root } = await page.send("DOM.getDocument", { depth: 0 });
    const query = async (selector) =>
      (
        await page.send("DOM.querySelectorAll", {
          nodeId: root.nodeId,
          selector,
        })
      ).nodeIds;
    const links = await query(".byline a");
    const bylines = await query(".byline");
    for (let i = 0; i < links.length; i++) {
      const where = `${route}, link ${i + 1}`;
      const rest = await page.evaluate(snapshotLink(i));
      const forced = [links[i], ...bylines];
      for (const nodeId of forced)
        await page.send("CSS.forcePseudoState", {
          nodeId,
          forcedPseudoClasses: ["hover"],
        });
      const hover = await page.evaluate(snapshotLink(i));
      for (const nodeId of forced)
        await page.send("CSS.forcePseudoState", {
          nodeId,
          forcedPseudoClasses: [],
        });
      if (rest.color === hover.color)
        findings.push(
          `${BYLINE_RULE}: ${where}: the colour does not change on hover (${rest.color})`,
        );
      for (const prop of Object.keys(rest)) {
        if (rest[prop] === hover[prop]) continue;
        const followsColour =
          rest[prop] === rest.color && hover[prop] === hover.color;
        if (!followsColour)
          findings.push(
            `${BYLINE_RULE}: ${where}: ${prop} changes on hover from ${rest[prop]} to ${hover[prop]}`,
          );
      }
      for (const [state, snap] of [
        ["at rest", rest],
        ["on hover", hover],
      ])
        if (!snap["text-decoration-line"].split(" ").includes("underline"))
          findings.push(
            `${BYLINE_RULE}: ${where}: no underline ${state} (text-decoration-line ${snap["text-decoration-line"]})`,
          );
    }
  }
  return { pages, findings };
}

const SHADOWS = String.raw`[...text.matchAll(/(rgba?\([^)]*\))\s+(-?\d+)px/g)]`;

// In the page: the hint animation of the nth table and what it draws at the
// start, middle and end of the scroll once the table is narrowed to 100 px so
// that it overflows. Each shadow is { x, visible }.
const measureTable = (index) => `(async () => {
  const el = document.querySelectorAll(".table-scroll")[${index}];
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  el.style.setProperty("width", "100px", "important");
  await frame();
  const anim = el.getAnimations().find((a) => a.animationName === "table-scroll-hint");
  const timeline = anim?.timeline;
  const out = {
    overflows: el.scrollWidth > el.clientWidth,
    animation: anim
      ? {
          scroll: typeof ScrollTimeline !== "undefined" && timeline instanceof ScrollTimeline,
          own: timeline?.source === el,
          axis: timeline?.axis,
        }
      : null,
    shadows: {},
  };
  const max = el.scrollWidth - el.clientWidth;
  for (const [name, left] of [["start", 0], ["middle", max / 2], ["end", max]]) {
    el.scrollLeft = left;
    await frame();
    const text = getComputedStyle(el).boxShadow;
    out.shadows[name] = ${SHADOWS}.map((m) => {
      const alpha = m[1].startsWith("rgba") ? Number(m[1].split(",")[3].replace(")", "")) : 1;
      return { x: Number(m[2]), visible: alpha > 0 };
    });
  }
  el.scrollLeft = 0;
  el.style.removeProperty("width");
  return out;
})()`;

// Same table with forced colours emulated and focus-visible forced. System
// colours are resolved here, in the page, never written as literals: they
// differ between macOS and the Linux runner.
const measureForced = (index) => `(async () => {
  const el = document.querySelectorAll(".table-scroll")[${index}];
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const resolve = (keyword) => {
    const probe = document.createElement("span");
    probe.style.cssText = "forced-color-adjust:none;color:" + keyword;
    document.body.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  };
  el.style.setProperty("width", "100px", "important");
  await frame();
  el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  await frame();
  const cs = getComputedStyle(el);
  const text = cs.boxShadow;
  const out = {
    canvasText: resolve("CanvasText"),
    highlight: resolve("Highlight"),
    bars: ${SHADOWS}.map((m) => m[1]),
    container: cs.forcedColorAdjust,
    table: getComputedStyle(el.querySelector(":scope > table")).forcedColorAdjust,
    outlineStyle: cs.outlineStyle,
    outlineColor: cs.outlineColor,
  };
  el.scrollLeft = 0;
  el.style.removeProperty("width");
  return out;
})()`;

// Expected [left bar, right bar] visible at the three scroll positions.
const HINT_STATES = {
  start: [false, true],
  middle: [true, true],
  end: [true, false],
};

export async function checkTableHint(page, routes) {
  const pages = await pagesWith(page, routes, ".table-scroll");
  if (!pages.length) return { pages, findings: [`${TABLE_RULE}: ${NO_PAGE}`] };
  const findings = [];
  await page.send("DOM.enable");
  await page.send("CSS.enable");
  for (const route of pages) {
    await page.open(route, { width: 375, height: 800, fontPx: 16 });
    const { root } = await page.send("DOM.getDocument", { depth: 0 });
    const { nodeIds } = await page.send("DOM.querySelectorAll", {
      nodeId: root.nodeId,
      selector: ".table-scroll",
    });
    for (let i = 0; i < nodeIds.length; i++) {
      const where = `${route}, table ${i + 1}`;
      const m = await page.evaluate(measureTable(i));
      if (!m.overflows) {
        findings.push(
          `${TABLE_RULE}: ${where}: the table does not overflow when narrowed`,
        );
        continue;
      }
      if (!m.animation) {
        findings.push(
          `${TABLE_RULE}: ${where}: no table-scroll-hint animation is running`,
        );
      } else {
        if (!m.animation.scroll || !m.animation.own)
          findings.push(
            `${TABLE_RULE}: ${where}: the animation is not bound to the scroll of the table itself`,
          );
        if (m.animation.axis !== "inline")
          findings.push(
            `${TABLE_RULE}: ${where}: the animation axis is ${m.animation.axis}, expected inline`,
          );
      }
      for (const [state, [left, right]] of Object.entries(HINT_STATES)) {
        const shadows = m.shadows[state];
        const ok =
          shadows.length === 2 &&
          shadows[0].x === -3 &&
          shadows[1].x === 3 &&
          shadows[0].visible === left &&
          shadows[1].visible === right;
        if (!ok)
          findings.push(
            `${TABLE_RULE}: ${where}: at the ${state} of the scroll the bars are ${JSON.stringify(shadows)}, expected left ${left} and right ${right}`,
          );
      }
      await page.send("Emulation.setEmulatedMedia", {
        features: [{ name: "forced-colors", value: "active" }],
      });
      await page.send("CSS.forcePseudoState", {
        nodeId: nodeIds[i],
        forcedPseudoClasses: ["focus-visible"],
      });
      const f = await page.evaluate(measureForced(i));
      await page.send("CSS.forcePseudoState", {
        nodeId: nodeIds[i],
        forcedPseudoClasses: [],
      });
      await page.send("Emulation.setEmulatedMedia", { features: [] });
      const forced = `${where}, forced colours`;
      if (f.bars.length !== 2 || f.bars.some((c) => c !== f.canvasText))
        findings.push(
          `${TABLE_RULE}: ${forced}: the bars are ${JSON.stringify(f.bars)}, expected CanvasText ${f.canvasText}`,
        );
      if (f.container !== "none")
        findings.push(
          `${TABLE_RULE}: ${forced}: the container has forced-color-adjust ${f.container}, expected none`,
        );
      if (f.table !== "auto")
        findings.push(
          `${TABLE_RULE}: ${forced}: the table has forced-color-adjust ${f.table}, expected auto`,
        );
      if (f.outlineStyle !== "solid" || f.outlineColor !== f.highlight)
        findings.push(
          `${TABLE_RULE}: ${forced}: the focus outline is ${f.outlineStyle} ${f.outlineColor}, expected solid Highlight ${f.highlight}`,
        );
    }
  }
  return { pages, findings };
}
