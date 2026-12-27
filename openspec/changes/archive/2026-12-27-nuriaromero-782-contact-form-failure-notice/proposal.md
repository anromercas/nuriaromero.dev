# Proposal

## Why

[NRD-782](https://nuriaromerodev.atlassian.net/browse/NRD-782). When the service that receives the contact form fails, the visitor reads its raw technical text, for example «Error 500 · x». When the connection fails, the notice does not say that the message was not sent and offers no other way to write. A person who wanted to contact may give up.

## What Changes

- Every failed send shows one notice in Spanish: the message was not sent, try again, or write by WhatsApp or by email, with a link for each.
- The notice never shows codes or texts of the service. The console keeps the status code or the network error, without personal data.
- The notice stays while the visitor edits the form and goes away when they press send again. It is announced to screen readers every time.
- The living requirement «The contact form behaviour does not change» gets one exception: the failed-send notice.

No radical change: no new dependency, service, field or legal text.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `contact-page`: the form requirement allows the failed-send notice to differ, and a new requirement defines that notice.

## Impact

`src/components/ContactForm.astro`, `src/scripts/contact-form.js` and the tests that pin the old notice. Only `/contacto/` uses the form.

## Out of scope

- What happens when the service does not answer: NRD-785.
- The fields, the data sent, its destination, the consent, the validation, the automatic second send and the confirmation. A connection cut can still deliver a message twice; the story accepts it.
- The privacy policy.

## Acceptance criteria

AC1: Dado que he rellenado el formulario, cuando el envío falla porque el servicio da un error o porque no hay conexión, entonces leo en español que mi mensaje no se ha enviado y tengo un enlace a WhatsApp y otro al correo.

AC2: Dado que el envío ha fallado, cuando leo el aviso, entonces no puedo ver códigos ni textos del servicio que recibe el formulario.

AC3: Dado que el envío ha fallado, cuando vuelvo al formulario, entonces conserva todo lo que escribí y puedo enviarlo otra vez.

AC4: Dado que uso un lector de pantalla, cuando el envío falla, una o varias veces seguidas, entonces oigo el aviso cada vez.

AC5: Dado que el envío funciona, cuando termina, entonces veo la misma confirmación que antes de este cambio.

AC6: Dado que el envío ha fallado, cuando corrijo o amplío lo que escribí, entonces el aviso y sus dos enlaces siguen visibles hasta que vuelvo a enviar.

AC7: Dado que el envío ha fallado, cuando abro el enlace a WhatsApp, entonces se abre en una pestaña nueva, el enlace lo avisa al lector de pantalla y el formulario conserva lo que escribí.
