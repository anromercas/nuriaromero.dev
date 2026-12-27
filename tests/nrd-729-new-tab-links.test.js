import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { withChromePage, chromeAvailable } from "./helpers/chrome-page.mjs";
import {
  openMobileMenu,
  closeMobileMenu,
  setWidth,
} from "./helpers/mobile-menu.mjs";
import { mainWordCount } from "../scripts/lib/page-contract.mjs";

// NRD-729: the accessible name of every link that opens a new tab ends with the
// notice, as Chrome computes it from the built dist/, without any visible change.
const dist = new URL("../dist", import.meta.url).pathname;
const ready = existsSync(`${dist}/index.html`) && chromeAvailable();
const skip =
  !ready && process.env.CI !== "true"
    ? "needs a built dist/ (pnpm build) and Chrome"
    : false;
const opts = { skip };

const NOTICE = "(se abre en una pestaña nueva)";
const NOTICE_ELEMENT = `span.sr-only[role="img"][aria-label="${NOTICE}"]`;
const NOTICE_TAG =
  /<span\b[^>]*aria-label="\(se abre en una pestaña nueva\)"[^>]*><\/span>/g;
const WHATSAPP = "Escríbeme por WhatsApp";

const bookingUrl = readFileSync(
  new URL("../src/data/site.ts", import.meta.url),
  "utf8",
).match(/bookingUrl\s*=\s*["']([^"']+)["']/)[1];

const htmlFiles = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? htmlFiles(path.join(dir, e.name))
      : e.name.endsWith(".html")
        ? [path.join(dir, e.name)]
        : [],
  );
const allPages = () =>
  ready
    ? htmlFiles(dist)
        .map((f) => "/" + path.relative(dist, f).replace(/index\.html$/, ""))
        .sort()
    : [];

// Chrome's accessibility node of the element matched by `selector`.
async function axNode({ send }, selector) {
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
  return nodes[0];
}
const nameOf = async (page, selector) =>
  (await axNode(page, selector)).name?.value ?? "";

// Marks the visible booking links and returns their visible text (whitespace folded).
const markBooking = (selector) => `(() => {
  const out = [];
  document.querySelectorAll("a[data-nrd729]").forEach((a) => a.removeAttribute("data-nrd729"));
  for (const a of document.querySelectorAll(${JSON.stringify(selector)})) {
    if (a.getAttribute("href") !== ${JSON.stringify(bookingUrl)}) continue;
    if (!a.checkVisibility({ visibilityProperty: true })) continue;
    a.setAttribute("data-nrd729", String(out.length));
    out.push(a.innerText.replace(/\\s+/g, " ").trim());
  }
  return out;
})()`;

async function bookingButtons(page, scope = "page") {
  const texts = await page.evaluate(
    markBooking(scope === "menu" ? "#mobile-menu a[href]" : "a[href]"),
  );
  const found = [];
  for (let i = 0; i < texts.length; i++)
    found.push({
      text: texts[i],
      name: await nameOf(page, `a[data-nrd729="${i}"]`),
    });
  return found;
}

// Marks every link with a target that opens a new tab and returns {href}[]. A link
// that is not rendered (menu button, review link of the form) or is hidden from the
// accessibility tree is cloned at the end of <body>: only the clone is measured.
const markNewTabLinks = `(() => {
  document.querySelectorAll("[data-nrd729-audit]").forEach((e) => e.remove());
  document.querySelectorAll("a[data-nrd729]").forEach((a) => a.removeAttribute("data-nrd729"));
  const out = [];
  for (const a of document.querySelectorAll("a[target]")) {
    if (["_self", "_top", "_parent"].includes(a.getAttribute("target"))) continue;
    let target = a;
    const rendered = a.checkVisibility({ visibilityProperty: true }) && !a.closest("[aria-hidden='true'], [hidden], [inert]");
    if (!rendered) {
      target = a.cloneNode(true);
      target.removeAttribute("hidden");
      target.setAttribute("data-nrd729-audit", "");
      target.style.cssText = "display:inline-block;position:static;visibility:visible;opacity:1";
      document.body.append(target);
    }
    target.setAttribute("data-nrd729", String(out.length));
    out.push({ href: a.getAttribute("href") });
  }
  return out;
})()`;

async function auditNewTabLinks(page, pages) {
  const problems = [];
  let count = 0;
  for (const pathname of pages) {
    await page.open(pathname, { width: 1280, height: 800, fontPx: 16 });
    const links = await page.evaluate(markNewTabLinks);
    for (let i = 0; i < links.length; i++) {
      count++;
      const name = await nameOf(page, `a[data-nrd729="${i}"]`);
      if (!name.endsWith(` ${NOTICE}`) || name.split(NOTICE).length !== 2)
        problems.push(
          `${pathname}: ${links[i].href}: name «${name}» does not end with the notice`,
        );
    }
  }
  return { problems, count };
}

test(
  "NRD-729 AC1 SCnew-tab-links-1: every booking name contains its visible text and ends with the notice, menu included",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async (page) => {
      for (const pathname of [
        "/",
        "/seo-local-sevilla/",
        "/seo-para-clinicas-capilares-sevilla/",
        "/automatizaciones/",
      ]) {
        await page.open(pathname, { width: 1280, height: 800, fontPx: 16 });
        for (const width of [320, 374, 375, 1280]) {
          await setWidth(page, width);
          const found = await bookingButtons(page);
          if (width <= 400) {
            await openMobileMenu(page, { pathname, width });
            found.push(...(await bookingButtons(page, "menu")));
            await closeMobileMenu(page, { pathname, width });
          }
          assert.ok(found.length > 0, `${pathname} @${width}px: no button`);
          for (const { name, text } of found) {
            assert.ok(
              name.includes(text),
              `${pathname} @${width}px: name «${name}» lacks «${text}»`,
            );
            assert.ok(
              name.endsWith(` ${NOTICE}`) && name.split(NOTICE).length === 2,
              `${pathname} @${width}px: name «${name}» does not end with the notice once`,
            );
          }
        }
      }
    });
  },
);

test(
  "NRD-729 AC2 SCnew-tab-links-2: WhatsApp, LinkedIn, GitHub, Google Maps, project and AEPD links end with the notice",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async (page) => {
      const endsWithNotice = (where, name) =>
        assert.ok(
          name.endsWith(` ${NOTICE}`),
          `${where}: name «${name}» does not end with the notice`,
        );
      await page.open("/", { width: 1280, height: 800, fontPx: 16 });
      const hrefs = await page.evaluate(`(() => {
        const out = {};
        const pick = (key, test) => {
          const a = [...document.querySelectorAll("a[target=_blank]")].find(test);
          out[key] = a ? (a.setAttribute("data-nrd729-pick", key), true) : false;
        };
        pick("whatsapp", (a) => a.id === "whatsapp-floating-button");
        pick("linkedin", (a) => a.innerText.trim().startsWith("LinkedIn") && a.closest("footer"));
        pick("github", (a) => a.innerText.trim().startsWith("GitHub") && a.closest("footer"));
        pick("maps", (a) => a.innerText.trim().startsWith("Ver en Google Maps"));
        pick("project", (a) => a.innerText.trim().startsWith("Visitar "));
        return out;
      })()`);
      for (const [key, found] of Object.entries(hrefs)) {
        assert.ok(found, `/: no ${key} link`);
        endsWithNotice(
          `/ ${key}`,
          await nameOf(page, `a[data-nrd729-pick="${key}"]`),
        );
      }
      await page.open("/privacidad/", { width: 1280, height: 800, fontPx: 16 });
      endsWithNotice(
        "/privacidad/ aepd",
        await nameOf(page, 'a[href="https://www.aepd.es"]'),
      );
    });
  },
);

test(
  "NRD-729 SCnew-tab-links-3: the WhatsApp name is exact, has no description, and the tooltip covers the circle only",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async (page) => {
      await page.open("/", { width: 1280, height: 800, fontPx: 16 });
      const sel = "#whatsapp-floating-button";
      const node = await axNode(page, sel);
      assert.equal(node.name.value, `${WHATSAPP} ${NOTICE}`);
      assert.equal(node.description?.value ?? "", "", "empty description");
      const probe = await page.evaluate(`(() => {
        const a = document.querySelector(${JSON.stringify(sel)});
        const r = a.getBoundingClientRect();
        const at = (x, y) => {
          const el = document.elementFromPoint(x, y);
          return {
            inside: !!el && (el === a || a.contains(el)),
            titled: el?.closest("[title]")?.getAttribute("title") ?? null,
            titleOnLink: a.hasAttribute("title"),
          };
        };
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        return {
          circle: [
            at(cx, cy),
            at(cx, r.top + 2),
            at(cx, r.bottom - 2),
            at(r.left + 2, cy),
            at(r.right - 2, cy),
          ],
          corners: [
            at(r.left + 2, r.top + 2),
            at(r.right - 2, r.top + 2),
            at(r.left + 2, r.bottom - 2),
            at(r.right - 2, r.bottom - 2),
          ],
        };
      })()`);
      for (const p of probe.circle) {
        assert.equal(p.titled, WHATSAPP);
        assert.equal(p.titleOnLink, false);
      }
      for (const p of probe.corners)
        assert.equal(p.inside, false, "the square corners are not the button");
    });
  },
);

test(
  "NRD-729 AC3 SCnew-tab-links-4: every link that opens a new tab on every built page ends with the notice",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async (page) => {
      const { problems, count } = await auditNewTabLinks(page, allPages());
      assert.ok(count > 0, "found no link that opens a new tab");
      assert.deepEqual(problems, []);
    });
  },
);

test(
  "NRD-729 AC3 SCnew-tab-links-5: the audit flags a link without the notice, hidden links included",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async (page) => {
      page.setRewrite((body, ext) =>
        ext !== ".html"
          ? body
          : body.replace(
              /<a [^>]*href="https:\/\/www\.aepd\.es"[^>]*>/,
              (tag) => tag.replace(` ${NOTICE}`, ""),
            ),
      );
      // The AEPD link carries the notice in its aria-label (D3).
      const privacy = await auditNewTabLinks(page, ["/privacidad/"]);
      assert.equal(privacy.problems.length, 1, privacy.problems.join("\n"));
      assert.match(
        privacy.problems[0],
        /\/privacidad\/: https:\/\/www\.aepd\.es:/,
      );

      // The menu's booking button is not rendered when the page loads.
      page.setRewrite((body, ext) =>
        ext !== ".html"
          ? body
          : body.replace(
              /(<a [^>]*drawer-booking[^>]*>[\s\S]*?)<span\b[^>]*aria-label="\(se abre en una pestaña nueva\)"[^>]*><\/span>([\s\S]*?<\/a>)/,
              "$1$2",
            ),
      );
      const menu = await auditNewTabLinks(page, ["/"]);
      assert.equal(menu.problems.length, 1, menu.problems.join("\n"));
      assert.ok(
        menu.problems[0].startsWith(`/: ${bookingUrl}:`),
        menu.problems[0],
      );
    });
  },
);

test(
  "NRD-729 AC4 SCnew-tab-links-6: taking the notice out changes no text, width or height of any link",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    const measure = `[...document.querySelectorAll("a[target]")].map((a) => {
      const r = a.getBoundingClientRect();
      return [a.getAttribute("href"), a.innerText, r.width, r.height].join("|");
    })`;
    await withChromePage(dist, async (page) => {
      for (const pathname of [
        "/",
        "/seo-local-sevilla/",
        "/portfolio/",
        "/privacidad/",
      ]) {
        await page.open(pathname, { width: 1280, height: 800, fontPx: 16 });
        for (const width of [320, 375, 1280]) {
          await setWidth(page, width);
          const notices = await page.evaluate(
            `document.querySelectorAll(${JSON.stringify(NOTICE_ELEMENT)}).length`,
          );
          assert.ok(notices > 0, `${pathname} @${width}px: no notice element`);
          const before = await page.evaluate(measure);
          await page.evaluate(
            `document.querySelectorAll(${JSON.stringify(NOTICE_ELEMENT)}).forEach((e) => e.remove())`,
          );
          const after = await page.evaluate(measure);
          assert.deepEqual(after, before, `${pathname} @${width}px`);
          await page.open(pathname, { width, height: 800, fontPx: 16 });
        }
      }
      await page.open("/privacidad/", { width: 1280, height: 800, fontPx: 16 });
      const text = await page.evaluate("document.body.innerText");
      assert.ok(
        text.includes("(www.aepd.es)."),
        "section 7 keeps «(www.aepd.es).»",
      );
    });
  },
);

test(
  "NRD-729 AC5 SCnew-tab-links-7: the notice adds no word to the budgets of the pages near their limit",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    for (const pathname of [
      "/",
      "/portfolio/",
      "/inteligencia-artificial/",
      "/tienda-online-sevilla/",
    ]) {
      const html = readFileSync(
        path.join(dist, pathname, "index.html"),
        "utf8",
      );
      const notices = html.match(NOTICE_TAG) ?? [];
      assert.ok(notices.length > 0, `${pathname}: no notice element`);
      for (const tag of notices)
        assert.ok(
          !tag.includes("data-word-budget"),
          `${pathname}: the notice carries data-word-budget`,
        );
      assert.equal(
        mainWordCount(html),
        mainWordCount(html.replace(NOTICE_TAG, "")),
        `${pathname}: the notice counts as page text`,
      );
    }
  },
);
