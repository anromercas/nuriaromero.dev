import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { withChromePage, chromeAvailable } from "./helpers/chrome-page.mjs";

// NRD-785: a send of the contact form with no answer in 20 s shows its own
// notice and ignores late answers. Driven in Chrome on the built /contacto/;
// fetch and the long timers are faked in the page, Formspree is blocked, so no
// real message leaves and no test waits 20 real seconds.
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

const TIMEOUT_TEXT =
  "No he podido confirmar que tu mensaje haya llegado. Puedes enviarlo otra vez o escribirme por WhatsApp o por correo.";
const FAILED_TEXT =
  "Tu mensaje no se ha enviado. Inténtalo de nuevo o escríbeme por WhatsApp o por correo.";
const CONFIRMATION =
  "✅ ¡Mensaje enviado correctamente! Te responderé en breve.";
const VALUES = {
  name: "Ana Prueba",
  email: "ana.prueba@example.com",
  phone: "600000000",
  message: "Mensaje de prueba para el formulario.",
};

async function openForm(page) {
  await page.send("Network.enable");
  await page.send("Network.setBlockedURLs", { urls: ["*formspree.io*"] });
  await page.open("/contacto/", { width: 1280, height: 900, fontPx: 16 });
  await page.evaluate(`(() => {
    window.__calls = [];
    window.__submits = 0;
    document.addEventListener("site:analytics", (e) => {
      if (e.detail?.name === "form_submit") window.__submits++;
    });
    console.error = () => {};
    // Fake clock for delays of 1 000 ms or more; shorter ones stay real.
    const realSet = window.setTimeout.bind(window);
    const realClear = window.clearTimeout.bind(window);
    let now = 0, seq = 0;
    const timers = new Map();
    window.setTimeout = (fn, ms = 0, ...args) => {
      if (ms < 1000) return realSet(fn, ms, ...args);
      const id = "fake" + ++seq;
      timers.set(id, { due: now + ms, fn: () => fn(...args) });
      return id;
    };
    window.clearTimeout = (id) => {
      if (typeof id === "string") timers.delete(id);
      else realClear(id);
    };
    window.__advance = (ms) => {
      const target = now + ms;
      for (;;) {
        const next = [...timers.entries()]
          .filter(([, t]) => t.due <= target)
          .sort((a, b) => a[1].due - b[1].due)[0];
        if (!next) break;
        timers.delete(next[0]);
        now = next[1].due;
        next[1].fn();
      }
      now = target;
      return true;
    };
    window.fetch = (url, init) => {
      const body = init?.body;
      const call = {
        data: body instanceof FormData ? Object.fromEntries(body.entries()) : String(body),
      };
      call.promise = new Promise((resolve, reject) => {
        call.settle = (how) =>
          how === "reject"
            ? reject(new TypeError("Failed to fetch"))
            : resolve(new Response("{}", { status: Number(how) }));
      });
      window.__calls.push(call);
      return call.promise;
    };
    return true;
  })()`);
}

const fill = `(() => {
  const v = ${JSON.stringify(VALUES)};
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
const frames = (n = 4) =>
  `new Promise((resolve) => { let i = ${n}; const t = () => (--i <= 0 ? resolve(true) : requestAnimationFrame(t)); requestAnimationFrame(t); })`;
const press = `(document.getElementById("submit-btn").click(), true)`;
const advance = (ms) => `window.__advance(${ms})`;
const settle = (i, how) =>
  `(window.__calls[${i}].settle(${JSON.stringify(how)}), true)`;
const buttonText = `document.getElementById("submit-btn").textContent.trim()`;
const noticeShown = `!document.getElementById("form-failure-notice").hidden`;
const noticeText = `document.getElementById("form-failure-notice").innerText.replace(/\\s+/g, " ").trim()`;

async function step(page, expression) {
  await page.evaluate(expression);
  await page.evaluate(frames());
}
const sendAndWait = async (page) => step(page, press);
async function deadline(page) {
  await step(page, advance(20000));
}

// The accessibility node of role alert whose subtree holds the text.
async function alertText(page) {
  const { nodes } = await page.send("Accessibility.getFullAXTree");
  const byId = new Map(nodes.map((n) => [n.nodeId, n]));
  const textOf = (n) =>
    [n.name?.value ?? "", ...(n.childIds ?? []).map((c) => textOf(byId.get(c)))]
      .join(" ")
      .replace(/\s+/g, " ");
  return nodes
    .filter((n) => n.role?.value === "alert" && !n.ignored)
    .map(textOf)
    .join(" | ");
}

test(
  "AC1 SCcontact-page-3: no answer in 20 s shows the new notice with both links",
  opts,
  async () => {
    await withChromePage(dist, async (page) => {
      await openForm(page);
      await page.evaluate(fill);
      await sendAndWait(page);
      await step(page, advance(19999));
      assert.equal(await page.evaluate(buttonText), "Enviando…");
      assert.equal(await page.evaluate(noticeShown), false);

      await step(page, advance(1));
      assert.equal(await page.evaluate(buttonText), "Enviar mensaje");
      assert.equal(await page.evaluate(noticeShown), true);
      assert.equal(await page.evaluate(noticeText), TIMEOUT_TEXT);
      assert.deepEqual(
        await page.evaluate(
          `[...document.querySelectorAll("#form-failure-notice a")].map((a) => a.getAttribute("href"))`,
        ),
        [WHATSAPP_URL, `mailto:${EMAIL}`],
      );
    });
  },
);

test(
  "AC1 SCcontact-page-4: one deadline counts both requests",
  opts,
  async () => {
    await withChromePage(dist, async (page) => {
      await openForm(page);
      await page.evaluate(fill);
      await sendAndWait(page);
      await step(page, advance(12000));
      await step(page, settle(0, "reject"));
      assert.equal(await page.evaluate("window.__calls.length"), 2);
      await step(page, advance(7999));
      assert.equal(await page.evaluate(noticeShown), false);
      await step(page, advance(1));
      assert.equal(await page.evaluate(noticeShown), true);
      assert.equal(await page.evaluate(noticeText), TIMEOUT_TEXT);
    });
  },
);

test(
  "AC2 SCcontact-page-5: the form keeps its values and a new send gets a new deadline",
  opts,
  async () => {
    await withChromePage(dist, async (page) => {
      await openForm(page);
      await page.evaluate(fill);
      await sendAndWait(page);
      await deadline(page);
      const kept = await page.evaluate(`(() => ({
        values: ["name", "email", "phone", "message"].map((id) => document.getElementById(id).value),
        consent: document.getElementById("privacy").checked,
        disabled: document.getElementById("submit-btn").disabled,
      }))()`);
      assert.deepEqual(kept.values, Object.values(VALUES));
      assert.equal(kept.consent, true);
      assert.equal(kept.disabled, false);
      await sendAndWait(page);
      const calls = await page.evaluate(`window.__calls.map((c) => c.data)`);
      assert.equal(calls.length, 2);
      assert.deepEqual(calls[1], calls[0]);
      await step(page, advance(19999));
      assert.equal(await page.evaluate(noticeShown), false);
      await step(page, advance(1));
      assert.equal(await page.evaluate(noticeShown), true);
    });
  },
);

test(
  "AC3 SCcontact-page-6: each deadline re-enters the alert with the new text only",
  opts,
  async () => {
    await withChromePage(dist, async (page) => {
      await openForm(page);
      await page.evaluate(fill);
      await page.evaluate(`(() => {
        window.__samples = [];
        const n = document.getElementById("form-failure-notice");
        const tick = () => { window.__samples.push(n.hidden); requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
        return true;
      })()`);
      await sendAndWait(page);
      await deadline(page);
      let text = await alertText(page);
      assert.match(text, /No he podido confirmar que tu mensaje haya llegado/);
      assert.doesNotMatch(text, /Tu mensaje no se ha enviado/);
      await sendAndWait(page);
      await deadline(page);
      text = await alertText(page);
      assert.match(text, /No he podido confirmar que tu mensaje haya llegado/);
      assert.doesNotMatch(text, /Tu mensaje no se ha enviado/);
      const samples = await page.evaluate("window.__samples");
      const runs = samples.filter((s, i) => i === 0 || s !== samples[i - 1]);
      assert.deepEqual(runs.slice(-4), [true, false, true, false]);
      // A failed send afterwards shows the failed-send text and not the new one.
      await sendAndWait(page);
      await step(page, settle(2, "500"));
      assert.equal(await page.evaluate(noticeText), FAILED_TEXT);
      text = await alertText(page);
      assert.match(text, /Tu mensaje no se ha enviado/);
      assert.doesNotMatch(text, /No he podido confirmar/);
    });
  },
);

test(
  "AC4 SCcontact-page-7 SCcontact-page-2: an answer in time wins and the deadline then changes nothing",
  opts,
  async () => {
    await withChromePage(dist, async (page) => {
      await openForm(page);
      await page.evaluate(fill);
      await sendAndWait(page);
      await step(page, advance(19999));
      await step(page, settle(0, "200"));
      assert.equal(
        await page.evaluate(
          `document.getElementById("form-status").textContent.trim()`,
        ),
        CONFIRMATION,
      );
      assert.equal(
        await page.evaluate(`document.getElementById("name").value`),
        "",
      );
      assert.equal(await page.evaluate("window.__submits"), 1);
      await step(page, advance(5000));
      assert.equal(await page.evaluate(noticeShown), false);
      assert.equal(await page.evaluate("window.__submits"), 1);
      assert.equal(
        await page.evaluate(
          `document.getElementById("form-status").textContent.trim()`,
        ),
        CONFIRMATION,
      );
      // Another send, answered with an error status in time.
      await page.evaluate(fill);
      await sendAndWait(page);
      await step(page, advance(19999));
      await step(page, settle(1, "500"));
      assert.equal(await page.evaluate(noticeText), FAILED_TEXT);
      await step(page, advance(5000));
      assert.equal(await page.evaluate(noticeText), FAILED_TEXT);
      assert.equal(
        await page.evaluate(
          `document.getElementById("form-timeout-lead").hidden`,
        ),
        true,
      );
    });
  },
);

test(
  "AC6 SCcontact-page-8: the notice stays while editing and goes away on a new press",
  opts,
  async () => {
    await withChromePage(dist, async (page) => {
      await openForm(page);
      await page.evaluate(fill);
      await sendAndWait(page);
      await deadline(page);
      await step(
        page,
        `(() => {
          for (const id of ["name", "email", "phone", "message"])
            document.getElementById(id).dispatchEvent(new Event("input", { bubbles: true }));
          return true;
        })()`,
      );
      assert.equal(await page.evaluate(noticeShown), true);
      assert.equal(
        await page.evaluate(
          `document.querySelectorAll("#form-failure-notice a").length`,
        ),
        2,
      );
      assert.equal(
        await page.evaluate(
          `document.querySelector("#form-failure-notice a").getAttribute("target")`,
        ),
        "_blank",
      );
      await sendAndWait(page);
      assert.equal(await page.evaluate(noticeShown), false);
      assert.equal(await page.evaluate(buttonText), "Enviando…");
    });
  },
);

test(
  "AC5 AC7 SCcontact-page-9: a late success changes nothing and is not reported",
  opts,
  async () => {
    await withChromePage(dist, async (page) => {
      await openForm(page);
      await page.evaluate(fill);
      await sendAndWait(page);
      await deadline(page);
      await step(page, settle(0, "200"));
      assert.equal(await page.evaluate(noticeShown), true);
      assert.equal(await page.evaluate(noticeText), TIMEOUT_TEXT);
      assert.equal(
        await page.evaluate(`document.getElementById("name").value`),
        VALUES.name,
      );
      assert.equal(
        await page.evaluate(
          `document.getElementById("form-status").textContent.trim()`,
        ),
        "",
      );
      assert.equal(
        await page.evaluate(
          `(() => { const r = document.getElementById("form-review-invite"); return !r || r.hidden; })()`,
        ),
        true,
      );
      assert.equal(await page.evaluate("window.__submits"), 0);
    });
  },
);

test(
  "AC5 SCcontact-page-10: a late connection failure starts no second request",
  opts,
  async () => {
    await withChromePage(dist, async (page) => {
      await openForm(page);
      await page.evaluate(fill);
      await sendAndWait(page);
      await deadline(page);
      await step(page, settle(0, "reject"));
      assert.equal(await page.evaluate("window.__calls.length"), 1);
      assert.equal(await page.evaluate(noticeShown), true);
    });
  },
);

test(
  "AC5 AC7 SCcontact-page-11: a late answer cannot act on a newer send",
  opts,
  async () => {
    await withChromePage(dist, async (page) => {
      await openForm(page);
      await page.evaluate(fill);
      await sendAndWait(page);
      await deadline(page);
      await sendAndWait(page);
      await step(page, settle(0, "200"));
      assert.equal(await page.evaluate(buttonText), "Enviando…");
      assert.equal(
        await page.evaluate(
          `document.getElementById("form-status").textContent.trim()`,
        ),
        "",
      );
      assert.equal(await page.evaluate("window.__submits"), 0);
      await step(page, settle(1, "200"));
      assert.equal(
        await page.evaluate(
          `document.getElementById("form-status").textContent.trim()`,
        ),
        CONFIRMATION,
      );
      assert.equal(await page.evaluate("window.__submits"), 1);
    });
  },
);

test("SCcontact-page-1: the markup baseline differs only by the two notice spans", () => {
  const baseline = readFileSync(
    new URL("./fixtures/contact-form.markup.txt", import.meta.url),
    "utf8",
  );
  const tail = " WhatsApp o por correo.";
  const failed = `<span id="form-failed-lead">${FAILED_TEXT.replace(tail, "")}</span>`;
  const timeout = `<span id="form-timeout-lead" hidden>${TIMEOUT_TEXT.replace(tail, "")}</span>`;
  assert.ok(baseline.includes(`${failed}${timeout} <a href={whatsappUrl}`));
  const rest = baseline.replace(failed, "").replace(timeout, "");
  assert.ok(!rest.includes("form-failed-lead"));
  assert.ok(!rest.includes("form-timeout-lead"));
});
