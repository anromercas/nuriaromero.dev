import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { withChromePage, chromeAvailable } from "./helpers/chrome-page.mjs";

// NRD-782: a failed send of the contact form shows one notice with WhatsApp and
// email links. Driven in Chrome on the built /contacto/; fetch is stubbed in the
// page and Formspree is blocked, so no real message can leave.
const dist = new URL("../dist", import.meta.url).pathname;
const ready = existsSync(`${dist}/index.html`) && chromeAvailable();
const skip =
  !ready && process.env.CI !== "true"
    ? "needs a built dist/ (pnpm build) and Chrome"
    : false;
const opts = { skip };

const site = readFileSync(
  new URL("../src/data/site.ts", import.meta.url),
  "utf8",
);
const field = (name) => site.match(new RegExp(`\\b${name}:\\s*"([^"]+)"`))[1];
const EMAIL = field("email");
const WHATSAPP_URL = `https://wa.me/${field("whatsapp")}?text=${encodeURIComponent(field("whatsappMessage"))}`;

const TEXT =
  "Tu mensaje no se ha enviado. Inténtalo de nuevo o escríbeme por WhatsApp o por correo.";
const CONFIRMATION =
  "✅ ¡Mensaje enviado correctamente! Te responderé en breve.";
const VALUES = {
  name: "Ana Prueba",
  email: "ana.prueba@example.com",
  phone: "600000000",
  message: "Mensaje de prueba para el formulario.",
};

// Opens /contacto/ with fetch replaced by a stub. mode(): "500" answers an error
// status whose body carries a service text, "422" repeats the visitor email,
// "reject" fails to connect, "ok" answers 200.
async function openForm(page, { width = 1280, height = 900 } = {}) {
  await page.send("Network.enable");
  await page.send("Network.setBlockedURLs", { urls: ["*formspree.io*"] });
  await page.open("/contacto/", { width, height, fontPx: 16 });
  await page.evaluate(`(() => {
    window.__calls = [];
    window.__mode = "500";
    window.__logs = [];
    const original = console.error;
    console.error = (...args) => {
      window.__logs.push(args.map((a) => (a instanceof Error ? a.message : typeof a === "object" ? JSON.stringify(a) : String(a))).join(" "));
    };
    window.fetch = (url, init) => {
      const body = init?.body;
      window.__calls.push({
        url: String(url),
        data: body instanceof FormData ? Object.fromEntries(body.entries()) : String(body),
      });
      const mode = window.__mode;
      if (mode === "reject") return Promise.reject(new TypeError("Failed to fetch"));
      if (mode === "ok") return Promise.resolve(new Response("{}", { status: 200 }));
      const text = mode === "422" ? "${VALUES.email} is not allowed" : "x-service-text";
      return Promise.resolve(new Response(JSON.stringify({ errors: [{ message: text }] }), { status: Number(mode) || 500 }));
    };
    return true;
  })()`);
}

const fill = (values = VALUES) =>
  `(() => {
    const v = ${JSON.stringify(values)};
    for (const id of ["name", "email", "phone", "message"]) {
      const el = document.getElementById(id);
      el.value = v[id];
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }
    const p = document.getElementById("privacy");
    p.checked = true;
    p.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  })()`;

const mode = (m) => `(window.__mode = ${JSON.stringify(m)}, true)`;
const press = `(document.getElementById("submit-btn").click(), true)`;
const idle = `new Promise((resolve) => {
  const t = () => {
    const b = document.getElementById("submit-btn");
    if (!b.disabled) requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)));
    else setTimeout(t, 20);
  };
  setTimeout(t, 20);
})`;
// A press, and the wait until the send is over and the notice had its two frames.
const send = (page) => page.evaluate(press).then(() => page.evaluate(idle));
const noticeShown = `!document.getElementById("form-failure-notice").hidden`;

test(
  "AC1 AC2 SCcontact-page-3: an error status shows the notice with both links and no service text",
  opts,
  async () => {
    await withChromePage(dist, async (page) => {
      await openForm(page);
      await page.evaluate(fill());
      await page.evaluate(mode("500"));
      await send(page);
      assert.equal(await page.evaluate(noticeShown), true);
      const notice = await page.evaluate(`(() => {
        const n = document.getElementById("form-failure-notice");
        return {
          text: n.innerText.replace(/\\s+/g, " ").trim(),
          hrefs: [...n.querySelectorAll("a")].map((a) => a.getAttribute("href")),
          page: document.body.innerText,
        };
      })()`);
      assert.equal(notice.text, TEXT);
      assert.deepEqual(notice.hrefs, [WHATSAPP_URL, `mailto:${EMAIL}`]);
      assert.doesNotMatch(notice.page, /Error 500|x-service-text/);
    });
  },
);

test(
  "AC1 SCcontact-page-4: no connection shows the same notice after two requests",
  opts,
  async () => {
    await withChromePage(dist, async (page) => {
      await openForm(page);
      await page.evaluate(fill());
      await page.evaluate(mode("reject"));
      await send(page);
      assert.equal(await page.evaluate(noticeShown), true);
      assert.equal(
        await page.evaluate(
          `document.getElementById("form-failure-notice").innerText.replace(/\\s+/g, " ").trim()`,
        ),
        TEXT,
      );
      assert.equal(await page.evaluate("window.__calls.length"), 2);
      assert.equal(
        await page.evaluate(
          `document.getElementById("form-failure-notice").querySelectorAll("a").length`,
        ),
        2,
      );
    });
  },
);

test(
  "AC3 SCcontact-page-5: the form keeps what was written and sends it again",
  opts,
  async () => {
    await withChromePage(dist, async (page) => {
      await openForm(page);
      await page.evaluate(fill());
      await page.evaluate(mode("500"));
      await send(page);
      const state = await page.evaluate(`(() => ({
        values: ["name", "email", "phone", "message"].map((id) => document.getElementById(id).value),
        consent: document.getElementById("privacy").checked,
        disabled: document.getElementById("submit-btn").disabled,
        label: document.getElementById("submit-btn").textContent.trim(),
      }))()`);
      assert.deepEqual(state.values, Object.values(VALUES));
      assert.equal(state.consent, true);
      assert.equal(state.disabled, false);
      assert.equal(state.label, "Enviar mensaje");
      await send(page);
      const calls = await page.evaluate("window.__calls");
      assert.equal(calls.length, 2);
      assert.deepEqual(calls[1].data.name, VALUES.name);
      assert.deepEqual(calls[1].data.message, VALUES.message);
      assert.deepEqual(calls[1].data, calls[0].data);
    });
  },
);

// The accessibility node of role alert whose subtree holds the notice text.
async function alertHoldsNotice(page) {
  const { nodes } = await page.send("Accessibility.getFullAXTree");
  const byId = new Map(nodes.map((n) => [n.nodeId, n]));
  const textOf = (n) =>
    [n.name?.value ?? "", ...(n.childIds ?? []).map((c) => textOf(byId.get(c)))]
      .join(" ")
      .replace(/\s+/g, " ");
  return nodes.some(
    (n) =>
      n.role?.value === "alert" &&
      !n.ignored &&
      textOf(n).includes("Tu mensaje no se ha enviado"),
  );
}

test(
  "AC4 SCcontact-page-6: the alert region exists before any send and the notice re-enters it each time",
  opts,
  async () => {
    await withChromePage(dist, async (page) => {
      await openForm(page);
      const region = await page.evaluate(`(() => {
        const r = document.getElementById("form-failure");
        return { role: r?.getAttribute("role"), hidden: r?.hidden, shown: r ? r.checkVisibility() : null,
                 noticeHidden: document.getElementById("form-failure-notice")?.hidden };
      })()`);
      assert.equal(region.role, "alert");
      assert.equal(region.hidden, false);
      assert.equal(region.noticeHidden, true);
      await page.evaluate(fill());
      await page.evaluate(mode("reject"));
      await page.evaluate(`(() => {
        window.__samples = [];
        const n = document.getElementById("form-failure-notice");
        const tick = () => { window.__samples.push(n.hidden); requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
        return true;
      })()`);
      await send(page);
      assert.equal(await alertHoldsNotice(page), true);
      await send(page);
      assert.equal(await alertHoldsNotice(page), true);
      const samples = await page.evaluate("window.__samples");
      const collapsed = samples.filter(
        (s, i) => i === 0 || s !== samples[i - 1],
      );
      assert.deepEqual(
        collapsed,
        [true, false, true, false],
        "hidden, shown, hidden, shown",
      );
    });
  },
);

test(
  "AC5 SCcontact-page-7 SCcontact-page-2: a send that works after a failure shows the usual confirmation; invalid shows only the summary",
  opts,
  async () => {
    await withChromePage(dist, async (page) => {
      await openForm(page);
      // Invalid press: field errors and summary, no notice.
      await page.evaluate(press);
      await page.evaluate(
        "new Promise((r) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(() => r(true))), 50))",
      );
      const invalid = await page.evaluate(`(() => ({
        errors: [...document.querySelectorAll(".field-error")].filter((e) => !e.hidden).length,
        summary: document.getElementById("form-error").textContent,
        notice: ${noticeShown},
      }))()`);
      assert.deepEqual(invalid, {
        errors: 4,
        summary: "Revisa los campos marcados.",
        notice: false,
      });
      await page.evaluate(fill());
      await page.evaluate(mode("500"));
      await send(page);
      assert.equal(await page.evaluate(noticeShown), true);
      await page.evaluate(mode("ok"));
      await send(page);
      const done = await page.evaluate(`(() => {
        const invite = document.getElementById("form-review-invite");
        return {
          notice: ${noticeShown},
          status: document.getElementById("form-status").textContent,
          invite: invite ? !invite.hidden : null,
          values: ["name", "email", "phone", "message"].map((id) => document.getElementById(id).value),
        };
      })()`);
      assert.equal(done.notice, false);
      assert.equal(done.status, CONFIRMATION);
      assert.notEqual(
        done.invite,
        false,
        "the review invite is visible when it exists",
      );
      assert.deepEqual(done.values, ["", "", "", ""]);
    });
  },
);

test(
  "AC6 SCcontact-page-8: the notice stays while the visitor edits and goes at the next press",
  opts,
  async () => {
    await withChromePage(dist, async (page) => {
      await openForm(page);
      await page.evaluate(fill());
      await page.evaluate(mode("500"));
      await send(page);
      for (const id of ["name", "email", "phone", "message"]) {
        await page.evaluate(`(() => {
          const el = document.getElementById(${JSON.stringify(id)});
          el.value += "x";
          el.dispatchEvent(new Event("input", { bubbles: true }));
          return true;
        })()`);
        assert.equal(await page.evaluate(noticeShown), true, `edit of ${id}`);
        assert.equal(
          await page.evaluate(
            `document.getElementById("form-failure-notice").querySelectorAll("a").length`,
          ),
          2,
        );
      }
      // A pending send: the notice is gone while it lasts.
      await page.evaluate(
        `(window.fetch = () => new Promise(() => {}), document.getElementById("submit-btn").click(), true)`,
      );
      assert.equal(await page.evaluate(noticeShown), false);
    });
  },
);

test(
  "AC7 SCcontact-page-9: the WhatsApp link opens a new tab and says so",
  opts,
  async () => {
    await withChromePage(dist, async (page) => {
      await openForm(page);
      const link = await page.evaluate(`(() => {
        const a = document.querySelector("#form-failure-notice a[href^='https://wa.me/']");
        return { target: a.getAttribute("target"), rel: a.getAttribute("rel") };
      })()`);
      assert.equal(link.target, "_blank");
      assert.equal(link.rel, "noopener noreferrer");
      await page.evaluate(fill());
      await page.evaluate(mode("500"));
      await send(page);
      const { root } = await page.send("DOM.getDocument", { depth: 0 });
      const { nodeId } = await page.send("DOM.querySelector", {
        nodeId: root.nodeId,
        selector: "#form-failure-notice a[href^='https://wa.me/']",
      });
      const { nodes } = await page.send("Accessibility.getPartialAXTree", {
        nodeId,
        fetchRelatives: false,
      });
      assert.equal(
        nodes[0].name.value,
        "WhatsApp (se abre en una pestaña nueva)",
      );
      assert.equal(
        await page.evaluate(`document.getElementById("message").value`),
        VALUES.message,
      );
    });
  },
);

test(
  "AC2 SCcontact-page-10: the console gets the status code and not the text of the service",
  opts,
  async () => {
    await withChromePage(dist, async (page) => {
      await openForm(page);
      await page.evaluate(fill());
      await page.evaluate(mode("422"));
      await send(page);
      const logs = (await page.evaluate("window.__logs")).join("\n");
      assert.match(logs, /422/);
      assert.doesNotMatch(logs, new RegExp(VALUES.email.replace(".", "\\.")));
      assert.doesNotMatch(logs, /not allowed/);
    });
  },
);

test(
  "AC1 SCcontact-page-3: on a phone the notice comes into view above the floating WhatsApp button",
  opts,
  async () => {
    await withChromePage(dist, async (page) => {
      await openForm(page, { width: 375, height: 667 });
      await page.evaluate(
        `document.getElementById("consent-reject")?.click(), true`,
      );
      await page.evaluate(fill());
      await page.evaluate(mode("500"));
      const place = (bottomGap) => `(() => {
        const b = document.getElementById("submit-btn").getBoundingClientRect();
        window.scrollBy({ top: b.bottom - (window.innerHeight - ${bottomGap}), behavior: "instant" });
        return true;
      })()`;
      await page.evaluate(place(0));
      await send(page);
      const view = await page.evaluate(`(() => {
        const n = document.getElementById("form-failure-notice").getBoundingClientRect();
        const w = document.getElementById("whatsapp-floating-button").getBoundingClientRect();
        return { top: n.top, bottom: n.bottom, vh: window.innerHeight, wTop: w.top };
      })()`);
      assert.ok(view.top >= 0, `top ${view.top}`);
      assert.ok(view.bottom <= view.vh, `bottom ${view.bottom} of ${view.vh}`);
      assert.ok(
        view.bottom <= view.wTop,
        `notice bottom ${view.bottom} above the WhatsApp button at ${view.wTop}`,
      );
      // Already in view: a new failure does not move the page.
      await page.evaluate(`(() => {
        const b = document.getElementById("submit-btn").getBoundingClientRect();
        window.scrollTo({ top: window.scrollY + b.top - 200, behavior: "instant" });
        return true;
      })()`);
      const before = await page.evaluate("window.scrollY");
      await send(page);
      assert.equal(await page.evaluate("window.scrollY"), before);
    });
  },
);

test(
  "AC1 AC3 SCcontact-page-5: after a failure sent with the keyboard, Tab goes to WhatsApp and then to the email link",
  opts,
  async () => {
    await withChromePage(dist, async (page) => {
      await openForm(page);
      await page.evaluate(fill());
      await page.evaluate(mode("500"));
      await page.evaluate(
        `document.getElementById("submit-btn").focus(), true`,
      );
      const key = async (k, code, vk, text) => {
        for (const type of ["keyDown", "keyUp"])
          await page.send("Input.dispatchKeyEvent", {
            type,
            key: k,
            code,
            windowsVirtualKeyCode: vk,
            ...(type === "keyDown" && text ? { text } : {}),
          });
      };
      await key("Enter", "Enter", 13, "\r");
      await page.evaluate(
        `new Promise((r) => { const t = () => (${noticeShown} ? r(true) : setTimeout(t, 20)); t(); })`,
      );
      await page.evaluate(idle);
      await key("Tab", "Tab", 9);
      assert.equal(
        await page.evaluate(`document.activeElement.getAttribute("href")`),
        WHATSAPP_URL,
      );
      await key("Tab", "Tab", 9);
      assert.equal(
        await page.evaluate(`document.activeElement.getAttribute("href")`),
        `mailto:${EMAIL}`,
      );
    });
  },
);
