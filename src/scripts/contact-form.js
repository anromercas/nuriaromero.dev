// SEO-27: extraído de ContactForm.astro (era `<script is:inline>`) para
// eliminar 'unsafe-inline' de script-src en la CSP. Comportamiento idéntico.
//
// Fix incluido en esta misma migración: el script original declaraba
// `const ENDPOINT`/`const form`/... en el top level del <script is:inline>.
// Al navegar repetidamente a /contacto/ mediante Astro View Transitions, el
// nuevo <script> insertado en el DOM se ejecutaba en el mismo scope global
// clásico, provocando `Uncaught SyntaxError: Identifier 'ENDPOINT' has
// already been declared`. Envolver toda la lógica en una función con su
// propio scope (como ya hacían WhatsAppButton y Header) y engancharla
// exclusivamente a `astro:page-load` (que también dispara en la carga
// inicial, igual que en WhatsAppButton) elimina la redeclaración de raíz y
// además reengancha el listener de submit al nuevo nodo #contact-form tras
// cada navegación (el formulario no usa transition:persist).
import { validateContactFields } from "./contact-form-validation.js";

function initContactForm() {
  const ENDPOINT = "https://formspree.io/f/mdklbyaz";
  // NRD-785: one limit for the whole send, both requests included.
  const SEND_DEADLINE_MS = 20_000;

  const form = document.getElementById("contact-form");

  // El listener queda enganchado a astro:page-load, que dispara en cada
  // navegación del sitio, no solo en /contacto/. Que el formulario no esté
  // presente en la página actual es la situación normal en el resto de
  // páginas, así que salimos en silencio (sin warning) en ese caso.
  if (!form) return;

  const statusEl = document.getElementById("form-status");
  // NRD-247: errors go to a role="alert" region; #form-status stays polite.
  const errorEl = document.getElementById("form-error");
  const submitBtn = document.getElementById("submit-btn");
  // Optional: only rendered when the GBP is verified (see ContactForm.astro).
  const reviewInvite = document.getElementById("form-review-invite");

  // NRD-782: failed-send notice, markup of ContactForm.astro in its own alert
  // region so editing a field (which clears #form-error) never removes it.
  const notice = document.getElementById("form-failure-notice");
  // NRD-785: two texts share the notice and its links; one is shown at a time.
  const failedLead = document.getElementById("form-failed-lead");
  const timeoutLead = document.getElementById("form-timeout-lead");

  if (
    !statusEl ||
    !errorEl ||
    !submitBtn ||
    !notice ||
    !failedLead ||
    !timeoutLead
  ) {
    console.warn("[ContactForm] Elementos no encontrados en el DOM.");
    return;
  }

  function setStatus(msg, type = "info") {
    statusEl.textContent = msg;
    statusEl.classList.remove(
      "text-red-600",
      "text-green-600",
      "text-gray-300",
    );
    if (type === "success") statusEl.classList.add("text-green-600");
    else if (type === "error") statusEl.classList.add("text-red-600");
    else statusEl.classList.add("text-gray-300");
  }

  function setError(msg) {
    errorEl.textContent = msg;
  }

  const FIELDS = ["name", "email", "message", "privacy"];

  function clearFieldError(field) {
    const control = document.getElementById(field);
    const errorP = document.getElementById(`${field}-error`);
    if (control) control.removeAttribute("aria-invalid");
    if (errorP) {
      errorP.textContent = "";
      errorP.hidden = true;
    }
    // Drop the summary once no field is left flagged.
    if (!form.querySelector('[aria-invalid="true"]')) setError("");
  }

  function showFieldError(field, message) {
    const control = document.getElementById(field);
    const errorP = document.getElementById(`${field}-error`);
    if (control) control.setAttribute("aria-invalid", "true");
    if (errorP) {
      errorP.textContent = `Error: ${message}`;
      errorP.hidden = false;
    }
  }

  function readValues() {
    const data = new FormData(form);
    return {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      message: String(data.get("message") ?? ""),
      privacy: form.elements.privacy?.checked === true,
    };
  }

  // Correcting a field clears its own error straight away.
  for (const field of FIELDS) {
    const control = document.getElementById(field);
    if (!control) continue;
    control.addEventListener("input", () => clearFieldError(field));
    control.addEventListener("change", () => clearFieldError(field));
  }

  function hideFailureNotice() {
    notice.hidden = true;
  }

  // Two frames, so a failure that comes back before the browser paints still
  // counts as new content of the alert region for a screen reader.
  // reason: "failed" | "timeout". The text is chosen while the notice is
  // hidden, so the alert announces only the right one.
  async function showFailureNotice(reason) {
    failedLead.hidden = reason !== "failed";
    timeoutLead.hidden = reason !== "timeout";
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
    notice.hidden = false;
    notice.scrollIntoView({ block: "nearest", behavior: "instant" });
  }

  function setReviewInvite(visible) {
    if (reviewInvite) reviewInvite.hidden = !visible;
  }

  async function postFormData() {
    const data = new FormData(form);
    return fetch(ENDPOINT, {
      method: "POST",
      body: data,
      headers: { Accept: "application/json" },
    });
  }

  async function postJSON() {
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());
    return fetch(ENDPOINT, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
  }

  // The answer, or null when the deadline passes first. Rejects if both
  // requests fail in time. The request is not cancelled (a slow message may
  // still arrive); its late result is just never read, and a late failure of
  // the first request does not start the second one.
  function sendWithDeadline() {
    let expired = false;
    let timer;
    const deadline = new Promise((resolve) => {
      timer = setTimeout(() => {
        expired = true;
        resolve(null);
      }, SEND_DEADLINE_MS);
    });
    const answer = postFormData().catch((err) => {
      if (expired) throw err;
      return postJSON();
    });
    return Promise.race([answer, deadline]).finally(() => clearTimeout(timer));
  }

  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();

    if (submitBtn.disabled) return;

    hideFailureNotice();

    const errors = validateContactFields(readValues());
    const invalid = new Map(errors.map((e) => [e.field, e.message]));
    for (const field of FIELDS) {
      if (invalid.has(field)) showFieldError(field, invalid.get(field));
      else clearFieldError(field);
    }
    if (errors.length) {
      setReviewInvite(false);
      setStatus("");
      // Clear first, then set on the next frame: identical text would not be
      // re-announced by screen readers on a repeated invalid submit.
      setError("");
      requestAnimationFrame(() => setError("Revisa los campos marcados."));
      document.getElementById(errors[0].field)?.focus();
      return;
    }

    submitBtn.disabled = true;
    const originalText = submitBtn.textContent || "Enviar mensaje";
    submitBtn.textContent = "Enviando…";
    setStatus("");
    setError("");
    setReviewInvite(false);

    try {
      const res = await sendWithDeadline();

      if (!res) {
        console.error("[ContactForm] Sin respuesta en 20 s");
        setReviewInvite(false);
        await showFailureNotice("timeout");
      } else if (res.ok) {
        setStatus(
          "✅ ¡Mensaje enviado correctamente! Te responderé en breve.",
          "success",
        );
        setReviewInvite(true);
        form.reset();
        document.dispatchEvent(
          new CustomEvent("site:analytics", {
            detail: {
              name: "form_submit",
              params: { placement: "contact_form" },
            },
          }),
        );
      } else {
        // The answer body is not read: it can repeat what the visitor wrote.
        console.error(`[ContactForm] Envío fallido: estado ${res.status}`);
        setReviewInvite(false);
        await showFailureNotice("failed");
      }
    } catch (err) {
      console.error("[ContactForm] Error de red/JS:", err);
      setReviewInvite(false);
      await showFailureNotice("failed");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });
}

document.addEventListener("astro:page-load", initContactForm);
