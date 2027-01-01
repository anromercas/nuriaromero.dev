# Proposal

## Why

[NRD-785](https://nuriaromerodev.atlassian.net/browse/NRD-785). The requests that send the contact form have no time limit. If the service does not answer, the button stays on «Enviando…» and the visitor does not know whether the message arrived. NRD-782 covers sends that fail, not this case.

## What Changes

- A send with no answer in 20 seconds ends with a notice: the message could not be confirmed, send it again, or write by WhatsApp or by email. It uses the notice area and the links of NRD-782.
- The 20 seconds cover the whole send, including the automatic second request.
- An answer that arrives after the notice changes nothing: the notice and the form stay, nothing else is sent and the send is not counted in analytics.
- The living requirement «The contact form behaviour does not change» gets one more exception: this notice.

No radical change: no new dependency, service, field or legal text.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `contact-page`: the form requirement allows the notice of an unconfirmed send, and two new requirements define that notice and what a late answer may do.

## Impact

`src/scripts/contact-form.js`, `src/components/ContactForm.astro`, the markup baseline and a new test file. Only `/contacto/` uses the form.

## Out of scope

- The data sent, its destination, the fields, the consent, the validation, the confirmation and the failed-send notice.
- Preventing duplicates: if the visitor sends again after the notice, the message can arrive twice. The story accepts it.
- Keeping the focus on the button while sending (NRD-782 design, D7).

## Acceptance criteria

AC1: Dado que he enviado el formulario, cuando pasan 20 segundos sin respuesta, entonces dejo de ver «Enviando…» y leo que no se ha podido confirmar si mi mensaje ha llegado, con un enlace a WhatsApp y otro al correo.

AC2: Dado que ha salido ese aviso, cuando vuelvo al formulario, entonces conserva todo lo que escribí y puedo enviarlo otra vez.

AC3: Dado que uso un lector de pantalla, cuando se agota el plazo, una o varias veces seguidas, entonces oigo cada vez el aviso de plazo agotado y no el de envío fallido.

AC4: Dado que el servicio contesta antes de 20 segundos, cuando termina el envío, entonces veo la confirmación o el aviso de fallo de siempre y no puedo ver el aviso de plazo agotado.

AC5: Dado que ha salido el aviso de plazo agotado, cuando el servicio contesta más tarde, entonces el aviso sigue visible, el formulario conserva lo que escribí y no se envía nada más de forma automática.

AC6: Dado que ha salido el aviso de plazo agotado, cuando corrijo lo que escribí o abro el enlace a WhatsApp, entonces el aviso y sus dos enlaces siguen visibles hasta que vuelvo a enviar, WhatsApp se abre en una pestaña nueva y el formulario conserva lo que escribí.

AC7: Dado que acepté la analítica, cuando se agota el plazo de un envío, entonces ese envío no se cuenta como envío correcto, aunque el servicio conteste más tarde.
