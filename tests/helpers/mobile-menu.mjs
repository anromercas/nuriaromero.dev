// Test helper (NRD-730): open and close the mobile menu waiting for a condition
// (with a deadline) instead of a fixed pause. Works on the `page` that
// withChromePage passes to its callback ({ evaluate, send }).

export const MENU_TIMEOUT_MS = 5000;

// Resolves true as soon as `condition` (a JS expression run in the page) is
// truthy, false when `timeoutMs` passes first.
const until = (condition, timeoutMs) => `new Promise((resolve) => {
  const end = performance.now() + ${timeoutMs};
  const check = () => {
    let ok = false;
    try { ok = !!(${condition}); } catch {}
    if (ok) return resolve(true);
    if (performance.now() > end) return resolve(false);
    setTimeout(check, 16);
  };
  check();
})`;

const visible = (el) =>
  `(${el})?.checkVisibility({ visibilityProperty: true })`;
const MENU = `document.getElementById("mobile-menu")`;
const BUTTON = `document.getElementById("mobile-menu-btn")`;
const BOOKING = `document.querySelector("#mobile-menu .drawer-booking")`;

const isOpen = `(${MENU})?.classList.contains("open")`;
const bookingInWindow = `(() => {
  const el = ${BOOKING};
  if (!el || !${visible("el")}) return false;
  const r = el.getBoundingClientRect();
  return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight
    && ${MENU}.getAnimations({ subtree: true }).length === 0;
})()`;

const click = `${BUTTON}.click(); true`;
const frames = `new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))`;

// Sets the window width and returns once the page sees it and has painted twice.
export async function setWidth(
  page,
  width,
  { height = 800, timeoutMs = MENU_TIMEOUT_MS } = {},
) {
  await page.send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  const ok = await page.evaluate(until(`innerWidth === ${width}`, timeoutMs));
  if (!ok) {
    const where = await page.evaluate("location.pathname");
    throw new Error(`${where} @${width}px: the window does not resize`);
  }
  await page.evaluate(frames);
}

// Opens the closed menu and waits until its booking button is fully inside the
// window and the menu has stopped moving.
export async function openMobileMenu(
  page,
  { pathname, width, timeoutMs = MENU_TIMEOUT_MS },
) {
  const fail = (what) => new Error(`${pathname} @${width}px: ${what}`);
  if (await page.evaluate(`!!(${isOpen})`))
    throw fail("the menu is already open");
  if (!(await page.evaluate(until(visible(BUTTON), timeoutMs))))
    throw fail("the menu button does not appear");
  await page.evaluate(click);
  if (
    !(await page.evaluate(
      until(
        `${isOpen} && ${visible(MENU)} && ${BUTTON}.getAttribute("aria-expanded") === "true"`,
        timeoutMs,
      ),
    ))
  )
    throw fail("the menu does not open");
  if (!(await page.evaluate(until(bookingInWindow, timeoutMs))))
    throw fail("the booking button of the menu is not visible in the window");
}

// Closes the open menu and waits until its booking button is no longer visible
// (it stays visible for 0.3 s after the click).
export async function closeMobileMenu(
  page,
  { pathname, width, timeoutMs = MENU_TIMEOUT_MS },
) {
  const fail = (what) => new Error(`${pathname} @${width}px: ${what}`);
  if (!(await page.evaluate(`!!(${isOpen})`)))
    throw fail("the menu is not open, it cannot be closed");
  await page.evaluate(click);
  if (
    !(await page.evaluate(
      until(`!(${isOpen}) && !${visible(BOOKING)}`, timeoutMs),
    ))
  )
    throw fail("the menu does not close");
}
