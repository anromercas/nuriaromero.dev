// Test helper (NRD-587): sample pages for the header, pill, panel and drawer
// measures of the reflow sweep, run in the installed Chrome. One page holds a
// site header (`header.site-header` with a `nav`), the «Servicios» panel, the
// menu button, the drawer with its submenu, and a few lines of inline script
// that open and close them as the site does. One fault at a time is added
// through `css` and the markup options. Node built-ins only.

const BASE_CSS = `
  body { margin: 0; font: 16px/1.4 sans-serif; }
  .site-header { position: fixed; top: 0; left: 0; width: 100%;
    display: flex; flex-direction: column; gap: 8px; }
  nav { position: relative; display: flex; align-items: center;
    justify-content: space-between; width: 90%; margin: 0 auto;
    min-height: 48px; padding: 0 12px; box-sizing: border-box; background: #234; }
  nav.second { width: 60%; }
  nav a, nav button { color: #fff; background: none; border: 0; font: inherit;
    padding: 8px; }
  .bar { display: none; }
  .header-bar-cta { display: none; }
  @media (min-width: 1000px) {
    .bar { display: flex; gap: 12px; }
    .header-bar-cta { display: inline-block; }
    #mobile-menu-btn { display: none; }
  }
  #servicios-menu { position: absolute; top: 100%; left: 0; min-width: 200px;
    background: #345; white-space: nowrap; }
  #servicios-menu[hidden] { display: none; }
  #servicios-menu a { display: block; }
  #mobile-menu { position: fixed; top: 0; right: 0; width: min(340px, 85vw);
    height: 100vh; overflow-y: auto; box-sizing: border-box; padding: 12px;
    background: #123; color: #fff; visibility: hidden;
    transform: translateX(100%);
    transition: transform 0.3s ease, visibility 0s linear 0.3s; }
  #mobile-menu.open { visibility: visible; transform: none;
    transition: transform 0.3s ease; }
  #mobile-menu a, #mobile-menu button { color: #fff; background: none;
    border: 0; font: inherit; padding: 8px; }
  #mobile-menu ul { list-style: none; margin: 0; padding: 0; }
  .mobile-accordion-row { display: flex; align-items: stretch; }
  .mobile-accordion-row span { flex: 1; padding: 8px; }
  .mobile-accordion-panel { display: grid; grid-template-rows: 0fr;
    overflow: hidden; transition: grid-template-rows 0.25s ease; }
  .mobile-accordion-panel.open { grid-template-rows: 1fr; }
  .mobile-accordion-panel > ul { min-height: 0; overflow: hidden; }
`;

// What the site's own script does, reduced to the clicks the sweep makes.
// "ok": everything works. "none": no script, nothing opens.
// "no-submenu": the drawer opens but its submenu never unfolds.
const SCRIPTS = {
  ok: `
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const menu = document.getElementById("mobile-menu");
  if (b.getAttribute("aria-controls") === "servicios-menu") {
    const p = document.getElementById("servicios-menu");
    p.hidden = !p.hidden;
  } else if (b.id === "mobile-menu-btn") {
    menu.classList.add("open");
  } else if (b.id === "mobile-menu-close") {
    menu.classList.remove("open");
    const panel = document.getElementById("mobile-submenu-servicios");
    panel.classList.remove("open");
    panel.setAttribute("inert", "");
  } else if (b.classList.contains("mobile-accordion-btn")) {
    const panel = document.getElementById("mobile-submenu-servicios");
    const open = !panel.classList.contains("open");
    panel.classList.toggle("open", open);
    panel.toggleAttribute("inert", !open);
  }
});`,
  none: "",
};
SCRIPTS["no-submenu"] = SCRIPTS.ok.replace(
  'b.classList.contains("mobile-accordion-btn")',
  "false",
);

const SITE_HEADER = ({ secondNav, inHeader }) => `
<header class="site-header">
  <nav>
    <a href="/">Logo</a>
    <button id="mobile-menu-btn" type="button" aria-controls="mobile-menu" aria-expanded="false">Menu</button>
    <div class="bar">
      <button type="button" aria-controls="servicios-menu" aria-expanded="false">Servicios</button>
      <div id="servicios-menu" hidden>
        <a href="/s1/">Diseno web</a>
        <a href="/s2/">SEO local</a>
      </div>
    </div>
    <a class="header-bar-cta" href="/reservar/">Reservar</a>
  </nav>${
    secondNav
      ? `
  <nav class="second"><a id="second-link" href="/x/">Segundo</a></nav>`
      : ""
  }${inHeader}
</header>`;

const NAV_LESS_HEADER = `
<header class="site-header"><a href="/">Logo</a></header>`;

const DRAWER = `
<div id="mobile-menu" role="dialog" aria-label="Menu">
  <button id="mobile-menu-close" type="button">Cerrar</button>
  <ul>
    <li><a href="/reservar/">Reservar</a></li>
    <li>
      <div class="mobile-accordion-row">
        <span>Servicios</span>
        <button type="button" class="mobile-accordion-btn" aria-expanded="false" aria-controls="mobile-submenu-servicios">v</button>
      </div>
      <div id="mobile-submenu-servicios" class="mobile-accordion-panel" inert>
        <ul>
          <li><a href="/s1/">Diseno web</a></li>
          <li><a href="/s2/">SEO local</a></li>
        </ul>
      </div>
    </li>
  </ul>
</div>`;

// The article header of a blog post: its own `header` with a table of
// contents `nav` and a link that sits outside the window and the pill.
export const ARTICLE_HEADER = `
<article><header class="post-header"><nav class="toc"><a id="author" href="/autora/" style="position: fixed; left: 3000px; top: 0">Autora</a></nav></header><p>Texto</p></article>`;

// options:
//   css          extra CSS, the fault of the page
//   articleBefore / articleAfter  an article header before / after the site header
//   secondNav    a second, narrower `nav` inside the site header
//   siteHeader   false: the page has no `header.site-header`
//   nav          false: the site header has no `nav`
//   script       "ok" | "none" | "no-submenu"
//   inHeader     extra markup at the end of the site header
//   noClose      true: the drawer has no close button
//   body         extra markup at the end of the body
export function headerPage({
  css = "",
  articleBefore = false,
  articleAfter = false,
  secondNav = false,
  siteHeader = true,
  nav = true,
  script = "ok",
  inHeader = "",
  noClose = false,
  body = "",
} = {}) {
  const header = !siteHeader
    ? `<header class="post-header"><a href="/">Inicio</a></header>`
    : nav
      ? SITE_HEADER({ secondNav, inHeader })
      : NAV_LESS_HEADER;
  return `<!doctype html><html lang="es"><head><meta charset="utf-8">
<title>Muestra</title>
<style>${BASE_CSS}${css}</style></head><body>
${articleBefore ? ARTICLE_HEADER : ""}${header}${articleAfter ? ARTICLE_HEADER : ""}
${noClose ? DRAWER.replace(/<button id="mobile-menu-close"[^>]*>[^<]*<\/button>/, "") : DRAWER}${body}
<script>${SCRIPTS[script]}</script>
</body></html>`;
}
