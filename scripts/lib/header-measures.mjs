// The measures of the reflow sweep that read the site header in the page
// (NRD-587): strings for Runtime.evaluate, built from one shared beginning so
// the helpers they use are written once. They hold no outer references.
//
// The site header is `header.site-header`, the class that names the container
// of the header's own CSS. A page without it throws `site header not found`,
// which stops the sweep: an empty list would be a silent pass. The article
// header of a blog post is never read.

// Helpers and the site header, shared by every measure.
const PRELUDE = `
  const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const rendered = (el) =>
    el.getClientRects().length > 0 && getComputedStyle(el).visibility === "visible";
  const label = (el) => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") +
    (el.classList.length ? "." + el.classList[0] : "");
  const text = (el) =>
    (el.textContent || el.getAttribute("alt") || el.getAttribute("aria-label") || "").trim().replace(/\\s+/g, " ").slice(0, 40);
  const box = (el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
  };
  const site = document.querySelector("header.site-header");
  if (!site) throw new Error("site header not found");
  const servicesButton = () => site.querySelector('button[aria-controls="servicios-menu"]');
`;

// Header controls: rendered links, buttons and images of the site header, plus
// the links of the opened «Servicios» dropdown, against the viewport.
export const HEADER_MEASURE = `(async () => {
  ${PRELUDE}
  const vw = window.innerWidth;
  const seen = new Set();
  const out = [];
  const collect = (els) => {
    for (const el of els) {
      if (seen.has(el) || !rendered(el)) continue;
      seen.add(el);
      const r = el.getBoundingClientRect();
      if (r.left < -0.5 || r.right > vw + 0.5)
        out.push({
          selector: label(el),
          text: text(el),
          left: Math.round(r.left),
          right: Math.round(r.right),
        });
    }
  };
  collect(site.querySelectorAll("a, button, img"));
  const trigger = servicesButton();
  if (trigger && rendered(trigger)) {
    trigger.click();
    await frames();
    collect(document.querySelectorAll("#servicios-menu a"));
    trigger.click();
  }
  return out;
})()`;

// Header pills: the border box of every rendered `nav` of the site header and
// every rendered control, each with the index of its closest `nav` (0 when it
// has none). The opened «Servicios» panel is a control of its own, flagged
// like its links so only its sides are judged.
export const PILL_MEASURE = `(async () => {
  ${PRELUDE}
  const bar = site.querySelector(".header-desktop-nav");
  const menuButton = document.querySelector("#mobile-menu-btn");
  const barShown = !!bar && rendered(bar) && !(menuButton && rendered(menuButton));
  const navs = [...site.querySelectorAll("nav")].filter(rendered);
  if (!navs.length) return { pills: [], controls: [], barShown };
  const navOf = (el) => Math.max(0, navs.indexOf(el.closest("nav")));
  const trigger = servicesButton();
  const opens = !!trigger && rendered(trigger);
  if (opens) {
    trigger.click();
    await frames();
  }
  const controls = [...site.querySelectorAll("a, button, img")]
    .filter(rendered)
    .map((el) => ({
      selector: label(el),
      text: text(el),
      ...box(el),
      nav: navOf(el),
      inDropdown: !!el.closest("#servicios-menu"),
    }));
  if (opens) {
    const panel = document.getElementById("servicios-menu");
    if (!panel || !rendered(panel))
      throw new Error("the Servicios panel did not open");
    controls.push({
      selector: label(panel),
      text: "",
      ...box(panel),
      nav: navOf(panel),
      inDropdown: true,
    });
    trigger.click();
  }
  return { pills: navs.map(box), controls, barShown };
})()`;
