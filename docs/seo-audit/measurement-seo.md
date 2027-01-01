# Protocolo de medición SEO

**Fecha de configuración:** 2026-09-21
**Propiedad:** `https://nuriaromero.dev/`
**Responsable:** Nuria Romero
**Estado:** GA4 y Search Console verificados en producción (2026-11-15, ver secciones fechadas); eventos de conversión cableados en la rama a la espera de promoción; pendientes de la usuaria al final

## Fuentes, permisos y límites

| Fuente                | Propiedad o configuración                                                   | Permiso mínimo                                                         | Estado local                                       | Pendiente                                                                        |
| --------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------- |
| Google Search Console | Dominio `nuriaromero.dev` o propiedad URL-prefix `https://nuriaromero.dev/` | Propietaria o usuaria completa para inspección, sitemap y exportes     | No se guardan tokens ni exportes en el repositorio | Verificar propiedad, sitemap y permisos humanos                                  |
| Google Analytics 4    | Stream web de `https://nuriaromero.dev/`                                    | Editora para configuración; lectora para informes                      | Código consent-gated y eventos allowlisted         | Confirmar stream, retención y recepción en producción                            |
| GTM                   | No habilitado por defecto                                                   | Solo tras decisión y container autorizado                              | No se incluye `GTM-*` ni script de Tag Manager     | Decidir si hace falta; documentar container y consentimiento antes de instalarlo |
| PSI / CrUX            | URLs públicas y origen                                                      | Sin credenciales para PSI web; CrUX depende de disponibilidad de campo | Se puede ejecutar manualmente fuera del repo       | Capturar fecha, estrategia, URL y disponibilidad real                            |

No se almacenan credenciales, tokens, cookies exportadas, datos personales, consultas identificables ni capturas de cuentas en el repositorio. Un ID de medición GA4 es un identificador público de configuración, no una credencial; el despliegue puede sobrescribirlo con `PUBLIC_GA4_MEASUREMENT_ID` sin modificar el código.

## Consentimiento y privacidad

- Antes de cargar la librería de Google, se envía `analytics_storage: denied`, junto con `ad_storage`, `ad_user_data` y `ad_personalization` en `denied`.
- GA4 solo se carga y solo recibe eventos después de aceptar la analítica. Rechazar guarda la preferencia y no activa eventos.
- No se envían nombres, emails, teléfonos, textos de formularios, URLs con query strings, identificadores de usuario ni contenido de mensajes.
- Los parámetros permitidos son contextuales y mínimos: `page_path`, `placement`, `contact_method` (`booking`, `phone`, `email`) y, cuando proceda, un `service_slug` no identificable.
- El formulario sigue siendo una conversión funcional de Formspree; su contenido no se replica en Analytics.
- El consentimiento debe poder revocarse desde la interfaz de cookies. Cambiar la configuración de medición requiere revisar la política de cookies y privacidad.

## Taxonomía de eventos

Los nombres son lower_snake_case y no se crean eventos ad hoc desde componentes.

| Evento           | Cuándo                                                                   | Parámetros permitidos                                                        | KPI relacionado           |
| ---------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------- | ------------------------- |
| `page_view`      | Cambio de ruta tras `astro:page-load` y consentimiento                   | `page_path`                                                                  | Sesiones y páginas vistas |
| `contact_click`  | Click en el CTA de reserva, en un enlace `tel:` o en un enlace `mailto:` | `contact_method` (`booking`, `phone` o `email`), `placement`, `service_slug` | Intención de contacto     |
| `whatsapp_click` | Click en el CTA de WhatsApp                                              | `placement`                                                                  | Intención de contacto     |
| `form_submit`    | Respuesta exitosa de Formspree                                           | `placement` (`contact_form`)                                                 | Lead enviado              |
| `form_error`     | Error de validación, red o proveedor                                     | `placement`, `error_type` genérico                                           | Salud del formulario      |
| `generate_lead`  | Solo si se decide usar una conversión GA4 separada                       | `placement`, `service_slug`                                                  | Lead atribuido            |

`form_submit` y `generate_lead` no deben dispararse juntos para el mismo envío salvo que se documente explícitamente la deduplicación en GA4. La implementación local mantiene la lista de eventos permitidos en `src/scripts/analytics-consent.js`; el cableado (NRD-82) es un único listener delegado en `AnalyticsConsent.astro` que traduce los enlaces de reserva, `tel:`, `mailto:` y `https://wa.me/` a estos eventos, más un evento DOM `site:analytics` que emite el formulario al enviarse correctamente. `placement` es el landmark más externo del enlace (`header`, `nav`, `main`, `footer`, `aside`) o `page`. Nunca se envían el teléfono, el email, el `href` ni campos del formulario.

## KPIs y línea base

La primera captura debe usar una ventana fija, fecha/hora, zona horaria, filtros, segmentos, propiedad y fuente. Hasta disponer del exporte correspondiente, cada celda permanece como **N/D**, no como cero.

| Área        | KPI                                                                 | Fuente          | Ventana inicial                      | Frecuencia                                      | Estado                                                                                                                |
| ----------- | ------------------------------------------------------------------- | --------------- | ------------------------------------ | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Visibilidad | Clicks, impresiones, CTR, posición media                            | Search Console  | 28 días antes de cada cambio         | Semanal; comparativa mensual                    | Líneas base 2026-11-14 y 2026-11-15 (ver abajo)                                                                       |
| Cobertura   | Páginas indexadas, excluidas y motivos                              | Search Console  | Fecha de captura                     | Semanal tras cambios técnicos                   | Parcial 2026-11-15: sitemap y URLs `/servicios/` (ver abajo)                                                          |
| Demanda     | Consultas, páginas y dispositivos                                   | Search Console  | Misma ventana que visibilidad        | Mensual                                         | Líneas base 2026-11-14 y 2026-11-15 (ver abajo)                                                                       |
| Experiencia | Core Web Vitals: LCP, INP, CLS y disponibilidad de CrUX             | CrUX / PSI      | Fecha, URL y estrategia documentadas | Tras cambios de plantilla; mensual si hay campo | N/D: ejecución externa pendiente                                                                                      |
| Adquisición | Usuarios/sesiones consentidas y landing pages                       | GA4             | 28 días antes/después                | Mensual                                         | GA4 recibe `page_view` desde la publicación de NRD-67 (2026-11-15); sin ventana de 28 días todavía (ver verificación) |
| Conversión  | `contact_click`, `whatsapp_click`, `form_submit`, leads confirmados | GA4 + Formspree | Misma ventana y atribución declarada | Semanal para alertas; mensual                   | N/D: eventos cableados en la rama, sin ventana en producción (ver abajo)                                              |

La posición media nunca se usa como KPI único. Los informes distinguen **dato observado**, **estimación**, **limitación** y **decisión**; no se atribuye causalidad a un deploy sin comparación temporal y contexto suficiente.

## Línea base 2026-11-14 (Search Console)

Fuente: Search Console API, propiedad `sc-domain:nuriaromero.dev`, búsqueda web, todos los países y dispositivos, consultada con una cuenta de servicio de solo lectura.
Fecha de captura: 2026-11-14

Ventana pedida: 28 días; la API devolvió datos del 2026-10-17 al 2026-11-11 (26 días con datos; los últimos días aún no están consolidados). CTR en porcentaje.

**Total del sitio:** 1.199 impresiones, 2 clics.

| Página                                                  | Clics | Impresiones | CTR    | Posición media                     |
| ------------------------------------------------------- | ----- | ----------- | ------ | ---------------------------------- |
| `/diseno-web-sevilla/`                                  | 1     | 570         | 0,18 % | 60,8                               |
| `/seo-local-sevilla/`                                   | 0     | 459         | 0 %    | 47,6                               |
| `/automatizaciones/`                                    | 0     | 41          | 0 %    | 27,3                               |
| `/sobre-mi/`                                            | 0     | 31          | 0 %    | 10,5                               |
| `/`                                                     | 0     | 30          | 0 %    | 27,5                               |
| `/desarrollo-software-medida/`                          | 0     | 16          | 0 %    | 28,8                               |
| `/blog/que-es-geo-posicionamiento-ia-negocios-sevilla/` | 1     | 13          | 7,69 % | 12,5                               |
| `/web-para-restaurantes-sevilla/`                       | 0     | 8           | 0 %    | 8,2                                |
| `/web-para-abogados-gestorias-sevilla/`                 | 0     | 5           | 0 %    | 10,6                               |
| `/contacto/`                                            | 0     | 5           | 0 %    | 5,0                                |
| `/web-para-clinicas-sevilla/`                           | 0     | 1           | 0 %    | 7,0                                |
| `/inteligencia-artificial/`, `/tienda-online-sevilla/`  | 0     | 0           | N/D    | N/D: sin impresiones en la ventana |

Otras URLs con impresiones: `/aviso-legal/` (9), `/servicios/automatizaciones/` (4), `/servicios/` (3), `https://n8n.nuriaromero.dev/` (3), `http://nuriaromero.dev/` (1).

**Consultas con más impresiones:** "diseñador web sevilla" (134, pos. 58,4), "diseño paginas web sevilla" (88, pos. 59,7), "seo local sevilla" (84, pos. 31,3), "aplicaciones web a medida sevilla" (61, pos. 70,6), "diseño de paginas web en sevilla" (56, pos. 56,3), "plan seo sevilla" (41, pos. 41,1), "presupuesto seo sevilla" (35, pos. 47,8). Ninguna con clics.

**Clics en reservar (GA4):** N/D. GA4 no ha recibido ningún dato (informe vacío del 2026-10-17 al 2026-11-13). Causa verificada el 2026-11-14 en producción: `src/components/AnalyticsConsent.astro` define `gtag` empujando un array (`dataLayer.push(args)`); gtag.js solo procesa objetos `arguments`, así que ignora `consent`, `js`, `config` y los eventos. Tras aceptar cookies se carga `gtag/js` pero no sale ninguna petición `/g/collect`; con el formato correcto (`function gtag(){dataLayer.push(arguments)}`) la misma página envía `POST region1.google-analytics.com/g/collect` (204). La línea base de GA4 empieza cuando el arreglo esté publicado.

**Sitemap:** Search Console solo tiene enviado `https://nuriaromero.dev/sitemap-0.xml` (2026-07-09, 24 URLs, 0 errores, 0 avisos). `sitemap-index.xml` no está enviado; enviarlo es una acción en la interfaz de Search Console.

**URLs antiguas `/servicios/*`:** en producción todas responden 301 a su ruta nueva (comprobado con `curl` el 2026-11-14). En la inspección de URLs, Google aún muestra estados de rastreos anteriores a la redirección: `/servicios/diseno-web-sevilla/` "Página con redirección"; `/servicios/desarrollo-software-medida/`, `/servicios/automatizaciones/`, `/servicios/inteligencia-artificial/` y `/servicios/` "Rastreada: actualmente sin indexar" (últimos rastreos entre 2026-08-19 y 2026-10-13). Ninguna está indexada. Revisar de nuevo en la próxima captura.

## Línea base 2026-11-15 (verificación de GA4)

Fuente: navegador automatizado (Chromium de Playwright, perfil limpio por prueba) contra `https://nuriaromero.dev/` y contra `pnpm preview` de la rama `feat/NRD-17-measurement-baseline` en `127.0.0.1`, con el mismo ID de medición `G-NCV98R3HW7`; registro de red del navegador (peticiones a `googletagmanager.com` y `google-analytics.com`).
Fecha de captura: 2026-11-15

**Producción, tras carga completa de `/` (el arreglo NRD-67 está publicado desde la promoción del 2026-11-15):**

| Estado                                                                  | Resultado observado                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rechazar                                                                | Ninguna petición a `googletagmanager.com` ni a `google-analytics.com`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Aceptar (estado limpio)                                                 | Carga `www.googletagmanager.com/gtag/js`; `POST region1.google-analytics.com/g/collect` con `en=page_view` responde 204.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Aceptar y revocar desde el pie (`#cookie-settings`, desmarcar, guardar) | **Producción, 2026-11-15 (solo `page_view`):** tras revocar no salió ninguna petición de páginas vistas y, al recargar con la preferencia guardada como rechazada, ninguna petición a Google. **Fuga detectada por QA el 2026-11-15 (NRD-94):** tras revocar, la medición mejorada de gtag.js (clic saliente) seguía enviando `POST region1.google-analytics.com/g/collect` con `en=click` y `ep.link_url` (URL completa del enlace saliente, incluido el teléfono y el texto en el botón de WhatsApp). Producción mantiene esta fuga hasta la próxima promoción de `develop` a `main`. **Rama con NRD-95, 2026-11-15, navegador automatizado sobre `pnpm preview`:** aceptar envía `page_view` y crea `_ga` y `_ga_NCV98R3HW7`; con consentimiento, un desplazamiento envía `scroll` (antes de revocar); tras revocar desde el pie no sale ninguna petición a `google-analytics.com` ni a `googletagmanager.com` al hacer clic en el enlace de LinkedIn y en el botón de WhatsApp, `window['ga-disable-G-NCV98R3HW7']` es `true`, no quedan cookies `_ga*` y `localStorage` guarda `rejected`; recargar con `rejected` y hacer clic en WhatsApp, navegar a un enlace interno y desplazarse tampoco envía nada. Volver a aceptar en la misma página envía un único `page_view`, restablece la marca a `false` y los eventos vuelven a salir (`whatsapp_click`, y el clic saliente de la medición mejorada, ya con consentimiento). Eventos de prueba desde `127.0.0.1`: excluir de la línea base. |

**Eventos de conversión (build de la rama, no en producción todavía):** el cableado de NRD-82 llega a producción con la próxima promoción de `develop` a `main`. Hasta entonces se verificó con `pnpm preview` en localhost enviando a la propiedad real. **Eventos de prueba (2026-11-15, origen `127.0.0.1`): excluir de la línea base.** Cada clic con consentimiento generó un único evento en `/g/collect` (204); sin consentimiento no salió ninguna petición.

| Clic con consentimiento                                       | `en` observado   | Parámetros `ep.*` observados                                                        |
| ------------------------------------------------------------- | ---------------- | ----------------------------------------------------------------------------------- |
| CTA de reserva (zona de contenido)                            | `contact_click`  | `contact_method=booking`, `placement=main` (valor observado por QA el 2026-11-15)   |
| CTA de reserva (cabecera)                                     | `contact_click`  | `contact_method=booking`, `placement=header` (valor observado por QA el 2026-11-15) |
| Teléfono del pie                                              | `contact_click`  | `contact_method=phone`, `placement=footer`                                          |
| Email del pie                                                 | `contact_click`  | `contact_method=email`, `placement=footer`                                          |
| Botón flotante de WhatsApp                                    | `whatsapp_click` | `placement=page`                                                                    |
| Formulario de contacto (respuesta simulada `ok` de Formspree) | `form_submit`    | `placement=contact_form`                                                            |
| Reserva tras navegar con View Transitions                     | `contact_click`  | `contact_method=booking` (un solo evento; `placement` no reverificado en esta fila) |

Observaciones: no aparece ningún teléfono, email, `href` ni campo del formulario en `ep.*`. Un enlace interno no genera evento de conversión. La medición mejorada de GA4 envía además `scroll` y `form_start`; `form_start` incluye `form_id` y el identificador y nombre del primer campo (no sus valores), ver "Pendientes de la usuaria". `ep.page_path` no aparece en las peticiones observadas (el diseño lo esperaba); no se ha investigado el motivo y la ruta de página no se ha verificado como parámetro del evento.

**Llegada a los informes de GA4:** `ga4_report` (Data API, propiedad `554924129`) devuelve sin filas el periodo 2026-11-12 a 2026-11-14, anterior a la publicación del arreglo; los informes estándar aún no incluyen el 2026-11-15. DebugView es una interfaz que el agente no abre: confirmación de la usuaria pendiente.

## Línea base 2026-11-15 (Search Console, 28 días)

Fuente: Search Console API (`gsc_query` y `gsc_inspect` de claude-seo con una cuenta de servicio de solo lectura), propiedad `sc-domain:nuriaromero.dev`, búsqueda web, todos los países y dispositivos. Posiciones de la captura de rangos de `seo/ranks/history.jsonl` (DataForSEO `serp_organic_live_advanced`, Sevilla, móvil, fecha 2026-11-13). Reservas de GA4 mediante la Data API (propiedad `554924129`).
Fecha de captura: 2026-11-15

Ventana pedida: 28 días. La API devolvió datos del 2026-10-18 al 2026-11-12 (26 días con datos; los últimos días aún no están consolidados). CTR en porcentaje. Las cifras difieren ligeramente de la línea base del 2026-11-14 porque la ventana se ha desplazado un día y los datos recientes se consolidan.

**Total del sitio:** 1.155 impresiones, 2 clics, CTR 0,17 %, posición media 51,2.

| Página                         | Clics                              | Impresiones                        | CTR                                | Posición media                     |
| ------------------------------ | ---------------------------------- | ---------------------------------- | ---------------------------------- | ---------------------------------- |
| `/`                            | 0                                  | 29                                 | 0 %                                | 27,8                               |
| `/seo-local-sevilla/`          | 0                                  | 457                                | 0 %                                | 47,2                               |
| `/diseno-web-sevilla/`         | 1                                  | 574                                | 0,17 %                             | 61,0                               |
| `/tienda-online-sevilla/`      | N/D: sin impresiones en la ventana | N/D: sin impresiones en la ventana | N/D: sin impresiones en la ventana | N/D: sin impresiones en la ventana |
| `/desarrollo-software-medida/` | 0                                  | 15                                 | 0 %                                | 27,1                               |
| `/automatizaciones/`           | 0                                  | 40                                 | 0 %                                | 26,1                               |
| `/inteligencia-artificial/`    | N/D: sin impresiones en la ventana | N/D: sin impresiones en la ventana | N/D: sin impresiones en la ventana | N/D: sin impresiones en la ventana |

**Consultas principales por página** (impresiones, posición media; ninguna con clics salvo que se indique):

- `/`: "consultor seo sevilla" (3, pos. 6,3); "desarrollador de aplicaciones freelance sevilla contacto email -site:linkedin.com ..." (2, pos. 86,5); "núria romero" (1, pos. 11,0); "opiniones dean romero" (1, pos. 36,0). Solo hay cuatro consultas con impresiones.
- `/seo-local-sevilla/`: "seo local sevilla" (85, pos. 30,8); "plan seo sevilla" (41, pos. 40,2); "presupuesto seo sevilla" (35, pos. 48,7); "anuncios de servicios locales google en sevilla" (25, pos. 60,0); "experto seo sevilla" (25, pos. 52,8).
- `/diseno-web-sevilla/`: "diseñador web sevilla" (136, pos. 58,6); "diseño paginas web sevilla" (88, pos. 60,3); "aplicaciones web a medida sevilla" (61, pos. 71,3); "diseño de paginas web en sevilla" (56, pos. 56,3); "diseño de paginas web sevilla" (46, pos. 55,4).
- `/tienda-online-sevilla/`: N/D: sin impresiones en la ventana.
- `/desarrollo-software-medida/`: "apps a medida sevilla" (6, pos. 42,7); "desarrollo de software a medida sevilla" (1, pos. 34,0). Solo hay dos consultas con impresiones.
- `/automatizaciones/`: "automatizacion procesos sevilla" (15, pos. 22,5); "automatización de procesos sevilla" (14, pos. 32,6); "automatización de procesos en sevilla" (4, pos. 11,5); "automatizaciones ia sevilla" (2, pos. 52,5).
- `/inteligencia-artificial/`: N/D: sin impresiones en la ventana.

**Clics en reservar (GA4, `contact_click` con `contact_method=booking`):** N/D: evento cableado en la rama el 2026-11-15 y sin publicar todavía en producción (llegará con la próxima promoción de `develop` a `main`), sin ventana completa. La historia de este evento empieza en la fecha de esa promoción. GA4 tampoco tiene datos de ninguna otra métrica en esta ventana (el informe de la Data API del 2026-10-18 al 2026-11-14 vuelve vacío).

**Posiciones (captura de rangos):** fichero `seo/ranks/history.jsonl` (no versionado, vive en el checkout principal), captura del 2026-11-13, Sevilla, móvil, 11 palabras clave medidas (la configuración actual define 12: "diseño tienda online sevilla" no estaba en esa captura). Sin posición orgánica de nuriaromero.dev en las 11; local pack comprobado en 5 (ausente en esas 5) y no evaluado en las otras 6, en los resultados consultados (el informe de rangos lo denomina "not ranking"; la profundidad consultada no está registrada en el fichero, así que no se afirma "fuera del top 100"). No se han hecho llamadas nuevas de rangos. Palabras clave: "seo local sevilla", "agencia seo sevilla", "posicionamiento web sevilla", "consultor seo sevilla", "como aparecer en google maps", "posicionamiento en ia", "inteligencia artificial para empresas sevilla", "diseño web sevilla", "cuanto cuesta una pagina web en sevilla", "tienda online sevilla", "desarrollo de software a medida sevilla". Las posiciones medias de Search Console de arriba (p. ej. "seo local sevilla", pos. 30,8) no contradicen la captura: miden impresiones reales en todas las ubicaciones, no una consulta fija en Sevilla.

**Sitemap:** `https://nuriaromero.dev/sitemap-index.xml` figura como enviado el 2026-11-14 (15:37 UTC), no pendiente, 24 URLs web enviadas, 0 errores, 0 avisos; `sitemap-0.xml` sigue enviado (2026-07-09, 24 URLs, 0 errores, 0 avisos). Cierra la acción pendiente de la línea base del 2026-11-14. La API no devuelve fecha de última lectura.

**URLs antiguas `/servicios/*`:** en producción responden 301 el 2026-11-15 (`curl`): `/servicios/` a `/`, y `/servicios/diseno-web-sevilla/`, `/servicios/desarrollo-software-medida/`, `/servicios/automatizaciones/` y `/servicios/inteligencia-artificial/` a su ruta nueva. Inspección de URLs de Google el 2026-11-15, sin cambios frente al 2026-11-14: `/servicios/diseno-web-sevilla/` "Page with redirect" (último rastreo 2026-10-04); `/servicios/`, `/servicios/desarrollo-software-medida/`, `/servicios/automatizaciones/` y `/servicios/inteligencia-artificial/` "Crawled - currently not indexed" (últimos rastreos 2026-08-19, 2026-10-13, 2026-09-14 y 2026-08-21). Ninguna está indexada; Google aún no ha vuelto a rastrearlas tras la redirección.

## Línea base 2026-11-15 (citación en IA)

Fuente: DataForSEO `serp_organic_live_advanced` (Google, Sevilla, español, móvil, profundidad 10, con `load_async_ai_overview`), una consulta por cada palabra clave de seguimiento definida en la configuración del proyecto; los dominios son las referencias del bloque AI Overview tal como las devuelve la API (se omiten las referencias a `google.com`, propias de Google).
Fecha de captura: 2026-11-15
Llamadas: 12 a `serp/google/organic/live/advanced` (una por palabra clave, ninguna repetida ni fallida), dentro del límite de 30 por ejecución.

Hechos observados, sin previsión de citas futuras. nuriaromero.dev no aparece en el AI Overview de ninguna de las 12 consultas, y su dominio no figura en ningún resultado de ninguna de las 12 respuestas (top 10 consultado).

| Palabra clave                                 | ¿AI Overview? | ¿Cita nuriaromero.dev?     | Dominios referenciados                                                             |
| --------------------------------------------- | ------------- | -------------------------- | ---------------------------------------------------------------------------------- |
| seo local sevilla                             | Sí            | No                         | inventtatte.com, grupodiasan.com                                                   |
| agencia seo sevilla                           | Sí            | No                         | bringconnections.com, seowolf.es, posicionatuwebsevilla.com, citysem.es            |
| posicionamiento web sevilla                   | Sí            | No                         | posicionatuwebsevilla.com, balboamedia.es, momoycia.com, citysem.es, seranking.com |
| consultor seo sevilla                         | Sí            | No                         | emprenderycrecer.emprenemjunts.es, dobuss.es, dobleo.com                           |
| como aparecer en google maps                  | Sí            | No                         | business.google.com, youtube.com, blog.hubspot.es, m.youtube.com                   |
| posicionamiento en ia                         | Sí            | No                         | bbva.com, promentconsulting.com, digital-nature.com, youtube.com                   |
| inteligencia artificial para empresas sevilla | Sí            | No                         | sevillaemprendedora.org, 10code.es, aslan.es                                       |
| diseño web sevilla                            | Sí            | No                         | bassali.es, saulsanchez.agency                                                     |
| cuanto cuesta una pagina web en sevilla       | Sí            | No                         | lourdesblanco.com, adrianpozo.es, bierzoseo.com                                    |
| tienda online sevilla                         | No            | No aplica: sin AI Overview | No aplica                                                                          |
| diseño tienda online sevilla                  | Sí            | No                         | sergiogarciamonge.es, estudiotipo.com, dondigital.es                               |
| desarrollo de software a medida sevilla       | Sí            | No                         | q2bstudio.com, vidasoft.es, grupodiasan.com                                        |

Resumen observado: 11 de las 12 consultas muestran AI Overview en Sevilla (móvil) el 2026-11-15; nuriaromero.dev no es referencia en ninguno.

**Prompts en ChatGPT y Perplexity (comprobación manual):** ningún agente de esta ejecución puede consultar ChatGPT ni Perplexity. Los resultados quedan pendientes de la usuaria (ver "Pendientes de la usuaria"); al rellenar la tabla, anotar fecha, herramienta y dominios citados, y solo hechos (citado / no citado).

| Prompt                                                                 | Fecha              | Herramienta | Dominios citados   |
| ---------------------------------------------------------------------- | ------------------ | ----------- | ------------------ |
| "¿Qué agencia o consultor de SEO local recomiendas en Sevilla?"        | Pendiente: usuaria | ChatGPT     | Pendiente: usuaria |
| "¿Qué agencia o consultor de SEO local recomiendas en Sevilla?"        | Pendiente: usuaria | Perplexity  | Pendiente: usuaria |
| "¿Cuánto cuesta una página web para un negocio en Sevilla?"            | Pendiente: usuaria | ChatGPT     | Pendiente: usuaria |
| "¿Cuánto cuesta una página web para un negocio en Sevilla?"            | Pendiente: usuaria | Perplexity  | Pendiente: usuaria |
| "¿Qué es el posicionamiento en IA (GEO) y quién lo ofrece en Sevilla?" | Pendiente: usuaria | ChatGPT     | Pendiente: usuaria |
| "¿Qué es el posicionamiento en IA (GEO) y quién lo ofrece en Sevilla?" | Pendiente: usuaria | Perplexity  | Pendiente: usuaria |

## Cadencia y registro de cambios

- **Antes del cambio:** guardar fecha, commit/deploy, rutas afectadas, objetivo, hipótesis y baseline disponible.
- **Después del cambio:** revisar errores de rastreo, sitemap, inspección de URLs representativas, eventos y métricas en la misma ventana; separar dato observado de interpretación.
- **Seguimiento:** revisión semanal de alertas técnicas y mensual de visibilidad, demanda, experiencia y conversiones.
- **Anotaciones:** registrar deploys, redirects, cambios de sitemap, contenidos, campañas y cambios de consentimiento. Las campañas se identifican con UTM solo cuando exista una campaña autorizada; nunca se usan UTMs como evidencia de ranking orgánico.

Plantilla mínima de anotación:

```text
Fecha/hora (Europe/Madrid):
Commit/deploy:
Rutas y sistemas afectados:
Cambio realizado:
Ventana baseline / post-cambio:
Fuente y filtros:
Dato observado:
Estimación (si aplica):
Limitación:
Decisión / siguiente revisión:
```

## Revisión de iteración

Rutina para revisar, página a página, el efecto de los cambios sobre las páginas propietarias de keywords. Es una rutina, no una captura: aquí no se anotan cifras; las que salgan de una revisión van a una sección nueva `## Línea base AAAA-MM-DD (...)` con `Fuente:` y `Fecha de captura:`.

### Cadencia

- Cada 2 a 4 semanas.
- La primera revisión de una página, no antes de 28 días tras la promoción a producción del cambio revisado (fecha de la promoción de `develop` a `main`).

### Páginas propietarias

| Página propietaria                                      | Keywords propietarias                                               |
| ------------------------------------------------------- | ------------------------------------------------------------------- |
| `/`                                                     | consultor seo sevilla                                               |
| `/seo-local-sevilla/`                                   | seo local sevilla, agencia seo sevilla, posicionamiento web sevilla |
| `/tienda-online-sevilla/`                               | diseño tienda online sevilla                                        |
| `/diseno-web-sevilla/`                                  | diseño web sevilla                                                  |
| `/diseno-web-seo-la-rinconada/`                         | diseño web la rinconada, seo la rinconada                           |
| `/desarrollo-software-medida/`                          | desarrollo de software a medida sevilla                             |
| `/inteligencia-artificial/`                             | inteligencia artificial para empresas sevilla                       |
| `/seo-para-ia/`                                         | posicionamiento en ia, seo para ia                                  |
| `/blog/como-aparecer-en-google-maps-negocio-sevilla/`   | como aparecer en google maps                                        |
| `/blog/cuanto-cuesta-una-pagina-web-en-sevilla/`        | cuanto cuesta una pagina web en sevilla                             |
| `/blog/que-es-geo-posicionamiento-ia-negocios-sevilla/` | que es geo                                                          |
| `/blog/precio-seo-local-sevilla/`                       | precio seo mensual                                                  |

### Qué se compara por página

Cada página se compara con las líneas base de NRD-17 ("Línea base 2026-11-14 (Search Console)", "Línea base 2026-11-15 (Search Console, 28 días)", "Línea base 2026-11-15 (verificación de GA4)" y "Línea base 2026-11-15 (citación en IA)"):

- **Search Console:** impresiones, clics, CTR y posición media en ventanas de 28 días, con filtro por página.
- **Posición de sus keywords:** histórico en `seo/ranks/history.jsonl`.
- **GA4:** clics de reserva (`contact_click` con `contact_method=booking`), filtrados por página.
- **Citación en IA:** presencia en citas de IA con el mismo método que "Línea base 2026-11-15 (citación en IA)".

### Registro por revisión

Extiende la "Plantilla mínima de anotación". Una copia por página y revisión, con los campos vacíos hasta tener el dato:

```text
Fecha:
Página:
Ventana (baseline / revisión):
Fuente y filtros:
Dato observado:
Pendiente: (qué se medirá, fuente y motivo)
Decisión:
```

Cada revisión guarda la salida de `node scripts/seo-review-window.mjs --today <último día de la ventana>`, sin editarla, en `docs/seo-audit/iteration-review-AAAA-MM-DD.json`, con la fecha de la revisión. `tests/iteration-review-check.test.js` compara las cifras con ese fichero. Lo que quede por medir se anota como «Pendiente», con qué se medirá, la fuente y el motivo.

Cuando la línea de una página da su medición por pendiente, la revisión lleva al menos una de las entradas «Pendiente:» de su fila. `tests/iteration-review-check.test.js` lee esta tabla. «Hueco:» no se usa en las revisiones.

| Línea de la página      | Entradas «Pendiente:» que valen                                  |
| ----------------------- | ---------------------------------------------------------------- |
| Citas en IA             | citas en el AI Overview de Google; citas en ChatGPT y Perplexity |
| Search Console, 28 días | cifras de Search Console                                         |
| Posiciones seguidas     | posiciones seguidas                                              |
| Contactos GA4           | contactos de GA4                                                 |
| Reservas GA4            | contactos de GA4                                                 |

### Cierre obligatorio

- Una decisión por página: **mantener**, **ajustar** (historia nueva o refinada en NRD-4 con la evidencia) o **escalar** al PO.
- Solo cifras observadas, fechadas y con fuente.
- Los huecos se marcan como "N/D" con su motivo.
- Ninguna nota promete posiciones.

Una página se mantiene solo por uno de estos motivos, escrito como «mantener, motivo «...»». Un motivo nuevo se añade primero aquí; `tests/iteration-review-check.test.js` lee esta lista:

- «cambio en ventana»: la página cambió en producción hace menos de 28 días. Exige la fecha a 28 días.
- «cambio sin rastrear»: han pasado los 28 días, pero Google no ha vuelto a rastrear la página desde el cambio.
- «datos insuficientes»: las impresiones de la ventana no permiten decidir.
- «sin empeorar»: las cifras de la revisión igualan o mejoran las de la línea base.
- «historia abierta»: ya hay una historia sin terminar que cambia la página.

### Paso de control

Comprobar que `seo.rankTracking.keywords` sigue coincidiendo con `keywordOwners` (lo guarda `tests/rank-tracking-keywords.test.js`). Si una página nueva gana una keyword propietaria, se propone al PO; el PO no edita la configuración, la cambia una historia.

## Línea base 2026-12-14 (revisión de iteración)

Fuente: Search Console API (`gsc_query`, `dataState: final`), propiedad `sc-domain:nuriaromero.dev`, búsqueda web, todos los países y dispositivos, leída el 2026-12-14 con `scripts/seo-review-window.mjs` y el lanzador de solo lectura (ventana de revisión y cifras por página); la ventana previa de contraste sale de la instantánea de Search Console del mismo día (estado local no versionado); histórico de posiciones `seo/ranks/history.jsonl` (DataForSEO `serp_organic_live_advanced`, Sevilla, móvil); líneas base de NRD-17 de este documento; fusiones de primer padre de `origin/main` (`git log origin/main --first-parent`) para las promociones.
Fecha de captura: 2026-12-14

Primera revisión de iteración (NRD-78) con la rutina «Revisión de iteración». La primera promoción de la fase 5 llegó a producción el 2026-11-16, así que el 2026-12-14 se cumplen los 28 días de AC1.

**Ventana de Search Console:** 2026-11-14 a 2026-12-11 (último día con datos finales: 2026-12-11). Ventana pedida: 28 días. Días con datos devueltos: 28.

**Contraste con la salida guardada (2026-12-22):** `docs/seo-audit/iteration-review-2026-12-14.json`, generada con `node scripts/seo-review-window.mjs --today 2026-12-11`; ninguna cifra cambia.

**Con qué se compara:** la línea base de NRD-17 «Línea base 2026-11-15 (Search Console, 28 días)» (2026-10-18 a 2026-11-12, 26 días con datos) y, para la página del post de GEO, «Línea base 2026-11-14 (Search Console)» (2026-10-17 a 2026-11-11, 26 días con datos). Como contraste con el mismo método y 28 días completos, la instantánea del mismo día trae la ventana previa 2026-10-17 a 2026-11-13. Las ventanas no se reescalan: tienen 26 y 28 días. CTR en porcentaje; las posiciones medias son medias de la ventana, no puestos de la SERP.

Capturas de posiciones usadas: 2026-11-13, 2026-11-27, 2026-12-04 y 2026-12-11, todas versionadas en `seo/ranks/history.jsonl` (50 filas).

La captura programada del 2026-12-18 aún no existe y no se usa.

En las cuatro capturas, las palabras clave medidas devuelven estado correcto y ninguna posición orgánica de nuriaromero.dev en los resultados consultados (la profundidad no consta en el fichero, así que no se afirma «fuera del top 100»). La palabra clave «que es geo» no figura en ninguna de las cuatro capturas. Las filas del 2026-11-13 etiquetan «posicionamiento en ia» con la página del post de GEO; hoy su página propietaria es `/seo-para-ia/` (las filas posteriores ya la usan). La posición se mide por palabra clave, no por página, así que la lectura no cambia.

**Contactos y huecos de toda la revisión:**

- **Contactos de GA4** (`contact_click`, propiedad `554924129`, informe Eventos, ventana 2026-11-14 a 2026-12-11, leída el 2026-12-20): 13 eventos de 3 usuarios: `/` 4, `/diseno-web-sevilla/` 3, `/sobre-mi/` 3, `/contacto/` 2 y `/seo-local-sevilla/` 1; ninguno en las demás páginas propietarias. El método de contacto (`contact_method`) no está registrado en GA4, así que no se pueden separar las reservas del teléfono ni del correo. Doce de los eventos son del 2026-11-15 y uno del 2026-11-19: la muestra no sirve para comparar páginas. Línea base de NRD-17: N/D (evento sin ventana en producción el 2026-11-15).
- **Pendiente: citas en el AI Overview de Google.** Qué se medirá: si el AI Overview de cada palabra clave propietaria cita a nuriaromero.dev. Fuente: DataForSEO, `serp_organic_live_advanced`, Sevilla, móvil, como en «Línea base 2026-11-15 (citación en IA)». Por qué está pendiente: son llamadas de pago sin presupuesto aprobado fuera de las ejecuciones programadas de SEO y de rangos. No se estima. En la lectura del 2026-11-15, la de esa línea base, nuriaromero.dev no aparece en ninguna de las 12 consultas. La lectura del 2026-12-22 (sección «Línea base 2026-12-22 (/seo-para-ia/, primeros 28 días)») solo trae contenido para «seo para ia», sin citación a nuriaromero.dev; las otras dos consultas quedan N/D.
- **Pendiente: citas en ChatGPT y Perplexity.** Qué se medirá: si sus respuestas a los prompts de «Línea base 2026-11-15 (citación en IA)» citan a nuriaromero.dev. Fuente: lectura manual en las dos herramientas. Por qué está pendiente: necesita una sesión atendida de la dueña. No se estima.

### `/`

- **Search Console, 28 días:** línea base 29 impresiones, 0 clics, CTR 0 %, posición 27,8; ventana previa 36 impresiones, 0 clics, CTR 0 %, posición 23,6; revisión 41 impresiones, 2 clics, CTR 4,88 %, posición 16,0.
- **Posiciones seguidas:** «consultor seo sevilla», sin posición orgánica en las cuatro capturas.
- **Contactos GA4:** 4 eventos de 1 usuario en la ventana; no se pueden separar las reservas.
- **Citas en IA:** pendientes; qué se medirá, la fuente y el motivo están en «Contactos y huecos de toda la revisión».
- **Promoción que mide la ventana:** 2026-12-09 (e94d19d, preguntas frecuentes de `src/data/page-faqs.ts`, que pinta la página); 5 días.
- **Decisión:** mantener, motivo «cambio en ventana»; revisar a partir del 2027-01-06.

### `/seo-local-sevilla/`

- **Search Console, 28 días:** línea base 457 impresiones, 0 clics, CTR 0 %, posición 47,2; ventana previa 494 impresiones, 0 clics, CTR 0 %, posición 47,5; revisión 515 impresiones, 0 clics, CTR 0 %, posición 49,2. Consulta con más impresiones en la revisión: «seo local sevilla» (85, posición 45,6; en la línea base 85, posición 30,8).
- **Posiciones seguidas:** «seo local sevilla», «agencia seo sevilla» y «posicionamiento web sevilla», sin posición orgánica en las cuatro capturas; local pack ausente en las cuatro.
- **Contactos GA4:** 1 evento de 1 usuario en la ventana; no se pueden separar las reservas.
- **Citas en IA:** pendientes; qué se medirá, la fuente y el motivo están en «Contactos y huecos de toda la revisión».
- **Promoción que mide la ventana:** 2026-12-10 (fb91103, componentes de `src/components/seo-local/`); antes, 2026-12-09 (e94d19d, la página y los datos de servicios). Esta revisión usa la del 2026-12-10, que es posterior a la del 2026-12-09 anotada en el refinamiento de NRD-78; 4 días.
- **Decisión:** mantener, motivo «cambio en ventana»; revisar a partir del 2027-01-07.

### `/tienda-online-sevilla/`

- **Search Console, 28 días:** línea base sin impresiones en la ventana; ventana previa y revisión sin impresiones devueltas por la instantánea. Es línea base sin impresiones, no ausencia de línea base.
- **Posiciones seguidas:** «diseño tienda online sevilla». N/D: sin línea base (no estaba en la captura del 2026-11-13); su primera captura, 2026-11-27, queda como referencia: sin posición orgánica en 2026-11-27, 2026-12-04 y 2026-12-11. «tienda online sevilla» (referencia navegacional), sin posición orgánica en las cuatro.
- **Contactos GA4:** ningún evento en la ventana; no se pueden separar las reservas.
- **Citas en IA:** pendientes; qué se medirá, la fuente y el motivo están en «Contactos y huecos de toda la revisión».
- **Promoción que mide la ventana:** 2026-12-10 (fb91103, `src/components/tienda-online/StoreScope.astro`); 4 días.
- **Decisión:** mantener, motivo «cambio en ventana»; revisar a partir del 2027-01-07.

### `/diseno-web-sevilla/`

- **Search Console, 28 días:** línea base 574 impresiones, 1 clic, CTR 0,17 %, posición 61,0; ventana previa 608 impresiones, 1 clic, CTR 0,16 %, posición 61,1; revisión 195 impresiones, 0 clics, CTR 0 %, posición 63,8. Caen las impresiones un 68 % entre la ventana previa y la revisión (608 a 195, cálculo sobre estas dos cifras). Consulta con más impresiones en la revisión: «diseño web sevilla» (58, posición 67,0).
- **Posiciones seguidas:** «diseño web sevilla», sin posición orgánica en las cuatro capturas; local pack ausente en las cuatro.
- **Contactos GA4:** 3 eventos de 1 usuario en la ventana; no se pueden separar las reservas.
- **Citas en IA:** pendientes; qué se medirá, la fuente y el motivo están en «Contactos y huecos de toda la revisión».
- **Promoción que mide la ventana:** 2026-12-10 (fb91103, la página y las preguntas frecuentes del servicio en `src/data/services.ts`); 4 días.
- **Decisión:** mantener, motivo «cambio en ventana»; revisar a partir del 2027-01-07. Evidencia para esa revisión: la causa de la caída no está medida. NRD-521 la sitúa desde el 2026-11-21. Antes de proponer una historia de cambio, esa revisión comprueba en Search Console si Google ha rastreado la página después del 2026-12-10 (inspección de URL; el último rastreo conocido es del 2026-11-19, anterior al cambio) y las impresiones de la semana 2026-12-11 a 2026-12-17, sin datos finales al cerrar esta revisión; si sigue sin impresiones, decide el PO.

### `/desarrollo-software-medida/`

- **Search Console, 28 días:** línea base 15 impresiones, 0 clics, CTR 0 %, posición 27,1; ventana previa 16 impresiones, 0 clics, CTR 0 %, posición 28,8; revisión 214 impresiones, 0 clics, CTR 0 %, posición 42,0. Consultas con más impresiones en la revisión: «desarrollo app sevilla» (50, posición 48,7), «apps a medida sevilla» (23, posición 31,8), «desarrollo apps sevilla» (23, posición 49,6), «aplicaciones web a medida sevilla» (22, posición 25,9), «software a medida sevilla» (22, posición 40,8).
- **Posiciones seguidas:** «desarrollo de software a medida sevilla», sin posición orgánica en las cuatro capturas; local pack ausente en las cuatro.
- **Contactos GA4:** ningún evento en la ventana; no se pueden separar las reservas.
- **Citas en IA:** pendientes; qué se medirá, la fuente y el motivo están en «Contactos y huecos de toda la revisión».
- **Promoción que mide la ventana:** 2026-12-09 (e94d19d, título y descripción de la página en `src/data/services.ts`); 5 días.
- **Decisión:** mantener, motivo «cambio en ventana»; revisar a partir del 2027-01-06. Propuesta para esa revisión, no una historia: valorar si «apps» entra en el título o en un H2 de la página, con la evidencia de las consultas de arriba; una sola ventana con ese salto no es tendencia.

### `/inteligencia-artificial/`

- **Search Console, 28 días:** línea base sin impresiones en la ventana; ventana previa sin impresiones devueltas; revisión 35 impresiones, 0 clics, CTR 0 %, posición 33,7. Consulta con más impresiones: «chatbot inteligente con ia sevilla» (26, posición 38,8). Es línea base sin impresiones, no ausencia de línea base.
- **Posiciones seguidas:** «inteligencia artificial para empresas sevilla», sin posición orgánica en las cuatro capturas.
- **Contactos GA4:** ningún evento en la ventana; no se pueden separar las reservas.
- **Citas en IA:** pendientes; qué se medirá, la fuente y el motivo están en «Contactos y huecos de toda la revisión».
- **Promoción que mide la ventana:** 2026-12-10 (fb91103, entrada del servicio en `src/data/services.ts`); 4 días.
- **Decisión:** mantener, motivo «cambio en ventana»; revisar a partir del 2027-01-07.

### `/seo-para-ia/`

- **Search Console, 28 días:** N/D: sin línea base. Su primera captura queda como referencia para la revisión siguiente: ventana 2026-11-14 a 2026-12-11, 15 impresiones, 0 clics, CTR 0 %, posición 62,9; sin impresiones en la ventana previa. Consulta con más impresiones: «seo para empresa de desarrollo de software de ia» (9, posición 80,7).
- **Posiciones seguidas:** «posicionamiento en ia», sin posición orgánica en las cuatro capturas. «seo para ia»: N/D: sin línea base (no estaba en la captura del 2026-11-13); su primera captura, 2026-11-27, queda como referencia: sin posición orgánica en 2026-11-27, 2026-12-04 y 2026-12-11.
- **Contactos GA4:** ningún evento en la ventana; no se pueden separar las reservas.
- **Citas en IA:** pendientes; qué se medirá, la fuente y el motivo están en «Contactos y huecos de toda la revisión».
- **Promoción que mide la ventana:** 2026-12-10 (fb91103, entrada `seoParaIa` en `src/data/services.ts`); 4 días.
- **Decisión:** mantener, motivo «cambio en ventana»; revisar a partir del 2027-01-07.

### `/blog/como-aparecer-en-google-maps-negocio-sevilla/`

- **Search Console, 28 días:** N/D: sin línea base en Search Console (el post no figura en las líneas base de NRD-17). Primera captura como referencia: ventana 2026-11-14 a 2026-12-11, 68 impresiones, 0 clics, CTR 0 %, posición 14,2; ventana previa 0 impresiones devueltas. Consulta con más impresiones: «posicionamiento google maps sevilla» (26, posición 13,1).
- **Posiciones seguidas:** «como aparecer en google maps», sin posición orgánica en las cuatro capturas (línea base de la captura del 2026-11-13).
- **Contactos GA4:** ningún evento en la ventana; no se pueden separar las reservas.
- **Citas en IA:** pendientes; qué se medirá, la fuente y el motivo están en «Contactos y huecos de toda la revisión».
- **Promoción que mide la ventana:** 2026-12-08 (09c3fb6, el post); 6 días.
- **Decisión:** mantener, motivo «cambio en ventana»; revisar a partir del 2027-01-05.

### `/blog/cuanto-cuesta-una-pagina-web-en-sevilla/`

- **Search Console, 28 días:** N/D: sin línea base en Search Console. Primera captura como referencia: ventana 2026-11-14 a 2026-12-11, 8 impresiones, 0 clics, CTR 0 %, posición 27,6; ventana previa 0 impresiones devueltas.
- **Posiciones seguidas:** «cuanto cuesta una pagina web en sevilla», sin posición orgánica en las cuatro capturas (línea base de la captura del 2026-11-13).
- **Contactos GA4:** ningún evento en la ventana; no se pueden separar las reservas.
- **Citas en IA:** pendientes; qué se medirá, la fuente y el motivo están en «Contactos y huecos de toda la revisión».
- **Promoción que mide la ventana:** 2026-12-10 (fb91103, el post); 4 días.
- **Decisión:** mantener, motivo «cambio en ventana»; revisar a partir del 2027-01-07.

### `/blog/que-es-geo-posicionamiento-ia-negocios-sevilla/`

- **Search Console, 28 días:** línea base («Línea base 2026-11-14 (Search Console)») 13 impresiones, 1 clic, CTR 7,69 %, posición 12,5; ventana previa 15 impresiones, 1 clic, CTR 6,67 %, posición 12,0; revisión 17 impresiones, 0 clics, CTR 0 %, posición 35,9.
- **Posiciones seguidas:** «que es geo»: N/D: sin línea base ni captura; no figura en ninguna de las cuatro capturas del histórico. Su primera captura queda como referencia para la revisión siguiente.
- **Contactos GA4:** ningún evento en la ventana; no se pueden separar las reservas.
- **Citas en IA:** pendientes; qué se medirá, la fuente y el motivo están en «Contactos y huecos de toda la revisión».
- **Promoción que mide la ventana:** 2026-12-08 (09c3fb6, el post); 6 días.
- **Decisión:** mantener, motivo «cambio en ventana»; revisar a partir del 2027-01-05.

### `/blog/precio-seo-local-sevilla/`

- **Search Console, 28 días:** N/D: sin línea base ni captura; el post se publica el 2026-12-20, después de esta revisión. Su primera captura queda como referencia para la revisión siguiente.
- **Posiciones seguidas:** «precio seo mensual»: N/D: sin línea base ni captura; entra en `seo.rankTracking.keywords` con la publicación. Su primera captura queda como referencia para la revisión siguiente.
- **Reservas GA4:** N/D: el post no existía en la ventana de esta revisión.
- **Citas en IA:** N/D: el post no existía en la ventana de esta revisión.
- **Promoción que mide la ventana:** 2026-12-20 (el post, NRD-438); 0 días.
- **Decisión:** mantener, motivo «cambio en ventana»; revisar a partir del 2027-01-17.

**Lectura de conjunto:** las diez páginas propietarias de la revisión cambiaron en una promoción de los últimos 28 días; la undécima, `/blog/precio-seo-local-sevilla/`, se publicó el 2026-12-20, después de la revisión, y queda en observación desde esa fecha, así que ninguna admite hoy una decisión de ajustar o escalar (AC5); es el resultado de la regla, no un fallo de la revisión. Las promociones del 2026-12-12 y del 2026-12-13 no tocan el código propio de ninguna de las diez. Ninguna nota de esta sección promete posiciones: las cifras son observaciones de una ventana y no prueban causa.

## Línea base 2026-12-22 (/seo-para-ia/, primeros 28 días)

Fuente: Search Console API (`gsc_query` de claude-seo con una cuenta de servicio de solo lectura, `dataState` final), propiedad `sc-domain:nuriaromero.dev`, búsqueda web, todos los países y dispositivos; el mapa de consultas propias sale de `keywordOwners` en `src/data/seo-intents.ts`; la fecha de promoción de NRD-433 sale de las fusiones de primer padre de `origin/main` (`git log origin/main --first-parent`, tras actualizar `origin` el 2026-12-22).
Fecha de captura: 2026-12-22

Ventana pedida: 28 días, del 2026-11-19 al 2026-12-16. La API devolvió datos de los 28 días a nivel de sitio. A nivel de la página `/seo-para-ia/` devolvió filas en 17 de esos 28 días (2026-11-19 a 2026-11-25, 2026-11-29, 2026-12-01 a 2026-12-03, 2026-12-07, 2026-12-08, 2026-12-12 a 2026-12-14 y 2026-12-16): un día sin fila es un día sin impresiones de esa página, no un dato que falte. Ventana de comparación (AC6): 2026-10-22 a 2026-11-18, 28 días pedidos y 28 devueltos a nivel de sitio. CTR en porcentaje; las posiciones medias son medias de la ventana, no puestos de la SERP. Toda la sección se tomó el 2026-12-22, no antes del 2026-12-19.

**Total del sitio en la ventana:** 1.275 impresiones, 4 clics, CTR 0,31 % (suma de las 28 filas diarias de la consulta por `date`; la suma de las filas por página da 1.333 impresiones, porque Search Console agrega distinto por dimensión, y no se usa como total).

### Página y consultas

| Página o consulta                           | Alcance                 | Clics | Impresiones | CTR | Posición media                     |
| ------------------------------------------- | ----------------------- | ----- | ----------- | --- | ---------------------------------- |
| `/seo-para-ia/`                             | página, 28 días         | 0     | 23          | 0 % | 56,2                               |
| «seo para ia» en `/seo-para-ia/`            | consulta + página       | N/D   | N/D         | N/D | N/D: sin impresiones en la ventana |
| «seo para ia» en todo el sitio              | consulta, todo el sitio | N/D   | N/D         | N/D | N/D: sin impresiones en la ventana |
| «posicionamiento en ia» en `/seo-para-ia/`  | consulta + página       | N/D   | N/D         | N/D | N/D: sin impresiones en la ventana |
| «posicionamiento en ia» en todo el sitio    | consulta, todo el sitio | N/D   | N/D         | N/D | N/D: sin impresiones en la ventana |
| «geo posicionamiento ia» en `/seo-para-ia/` | consulta + página       | N/D   | N/D         | N/D | N/D: sin impresiones en la ventana |
| «geo posicionamiento ia» en todo el sitio   | consulta, todo el sitio | N/D   | N/D         | N/D | N/D: sin impresiones en la ventana |

Las dos consultas con impresiones de `/seo-para-ia/` en la ventana son «seo para empresa de desarrollo de software de ia» (12 impresiones, posición 74,2, 0 clics) y «seo para empresas de desarrollo de software de ia» (6 impresiones, posición 63,3, 0 clics). Search Console no expone las consultas anónimas, así que las dos no suman las 23 impresiones de la página; la diferencia no se estima. Ninguna de las dos es una de las tres consultas de AC1.

### Tramos de NRD-433

El título y la descripción nuevos de `/seo-para-ia/` (NRD-433, commit `868c2ad`, 2026-12-09) llegaron a producción dentro de la ventana, el 2026-12-10: el primer merge de primer padre de `origin/main` que lo contiene es la promoción «Merge pull request #244 from anromercas/develop» (`fb91103`, 2026-12-10 08:17 +01:00); la promoción anterior (`e94d19d`, 2026-12-09 08:17) es anterior al commit. El 2026-12-10 no entra en ningún tramo, porque Search Console es diario y la hora de despliegue lo partiría.

Comprobación (2026-12-22): el listado de fusiones de primer padre de `origin/main` entre el 2026-12-08 y el 2026-12-11 (formato `%h %cI %s`) devuelve `e94d19d 2026-12-09T08:17:39+01:00 Merge pull request #232` y `fb91103 2026-12-10T08:17:57+01:00 Merge pull request #244`; el commit `868c2ad` tiene fecha `2026-12-09T09:54:29+01:00`; la comprobación de ascendencia sale con 1 (no lo contiene) para `e94d19d` y con 0 (lo contiene) para `fb91103`. El listado de primer padre con `--ancestry-path 868c2ad..origin/main` no devuelve nada en este caso, porque el commit entra por el segundo padre de la promoción.

| Tramo                            | Días devueltos (sitio / página) | Clics | Impresiones | CTR | Posición media |
| -------------------------------- | ------------------------------- | ----- | ----------- | --- | -------------- |
| Antes: 2026-11-19 a 2026-12-09   | 21 / 13                         | 0     | 15          | 0 % | 62,9           |
| Después: 2026-12-11 a 2026-12-16 | 6 / 4                           | 0     | 8           | 0 % | 43,6           |

Las tres consultas de AC1 no tienen impresiones en ninguno de los dos tramos (N/D: sin impresiones en la ventana). Las dos consultas de la página son las mismas en los dos tramos: «seo para empresa de desarrollo de software de ia» (antes 9 impresiones, posición 80,7; después 3, posición 54,7) y «seo para empresas de desarrollo de software de ia» (antes 3, posición 69,7; después 3, posición 57,0). Los tramos son de 21 y 6 días y el volumen es muy pequeño: no se lee un efecto del cambio de título.

### Canibalización (AC2, AC6, ADR 0013)

Consultas propias, de `keywordOwners`: «consultor seo sevilla» (`/`) y «seo local sevilla», «agencia seo sevilla» y «posicionamiento web sevilla» (`/seo-local-sevilla/`). Comparación por página y consulta exacta, 2026-10-22 a 2026-11-18 frente a 2026-11-19 a 2026-12-16 (clics / impresiones / posición media):

| Consulta propia               | Página propietaria    | Antes (28 días)      | Ventana (28 días)    | `/seo-para-ia/` en la ventana | Lectura               |
| ----------------------------- | --------------------- | -------------------- | -------------------- | ----------------------------- | --------------------- |
| «consultor seo sevilla»       | `/`                   | 0 / 4 / 10,0         | 1 / 5 / 2,6          | sin impresiones               | sin pérdida observada |
| «seo local sevilla»           | `/seo-local-sevilla/` | 0 / 83 / 29,5        | 0 / 88 / 45,4        | sin impresiones               | sin pérdida observada |
| «agencia seo sevilla»         | `/seo-local-sevilla/` | N/D: sin impresiones | N/D: sin impresiones | sin impresiones               | sin pérdida observada |
| «posicionamiento web sevilla» | `/seo-local-sevilla/` | N/D: sin impresiones | N/D: sin impresiones | sin impresiones               | sin pérdida observada |

Por página, sin filtrar por consulta: `/` pasa de 0 clics, 30 impresiones y posición 24,2 a 2 clics, 49 impresiones y posición 14,9; `/seo-local-sevilla/` pasa de 0 clics, 464 impresiones y posición 46,1 a 0 clics, 513 impresiones y posición 48,3. En «seo local sevilla» la posición media baja de 29,5 a 45,4, pero `/seo-para-ia/` no tiene ninguna impresión en esa consulta ni en ninguna de las otras tres, así que la bajada no se atribuye a ella (no se investiga aquí otra causa).

**Consultas con «Sevilla» en las que aparece `/seo-para-ia/`:** ninguna, ni en la ventana ni en el tramo de antes ni en el de después (en el periodo de comparación la página aún no tenía filas). Coincide con el mapa: `/seo-para-ia/` no es dueña de ninguna consulta con «Sevilla».

**Conclusión: alguna ha perdido consultas frente a `/seo-para-ia/`: no.** Ni la home ni `/seo-local-sevilla/` pierden una consulta propia frente a `/seo-para-ia/`, porque la página no tiene impresiones en ninguna de las cuatro.

**Dato del PO sobre el post de GEO (comentario del 2026-12-22 en NRD-261, ventana de Search Console 2026-11-22 a 2026-12-19, distinta de la de esta línea base):** el post `/blog/que-es-geo-posicionamiento-ia-negocios-sevilla/` recibe «agencia geo sevilla» (24 impresiones, posición 53,1), «consultoría geo en sevilla» (15, 36,2) y «posicionamiento geo sevilla» (9, 19,2), sin clics. En la ventana de esta línea base (misma fuente, lectura del 2026-12-22): «agencia geo sevilla» 0 clics, 15 impresiones, posición 52,1 y «consultoría geo en sevilla» 0 clics, 8 impresiones, posición 34,8, las dos en el post; «posicionamiento geo sevilla» no tiene filas. En el periodo de comparación: «agencia geo sevilla» 4 impresiones (posición 15,5) y «consultoría geo en sevilla» 2 (posición 35,0). Ninguna de las tres aparece en `/seo-para-ia/`: este registro no muestra que `/seo-para-ia/` recoja búsquedas con «Sevilla», así que no hay datos que justifiquen cambiar de dueña (según el comentario del PO, ADR 0013 asigna «agencia geo sevilla» y «consultoría geo en sevilla» a `/seo-local-sevilla/`).

### Citas en IA

Fuente: DataForSEO `serp_organic_live_advanced` (Google, Sevilla, español, móvil, profundidad 10), una consulta por «seo para ia», «posicionamiento en ia» y «geo posicionamiento ia» (AC1, última cláusula, y AC7), con el método de «Línea base 2026-11-15 (citación en IA)». La herramienta usada en esta sesión no expone el parámetro `load_async_ai_overview`: cuando Google carga el AI Overview de forma asíncrona, la respuesta dice que el bloque existe pero no trae su contenido ni sus referencias.
Fecha de captura: 2026-12-22
Llamadas: 3 a `serp/google/organic/live/advanced` (una por palabra clave, ninguna repetida ni fallida), las tres aprobadas por la dueña el 2026-12-22 (acción NRD-261-20261222-1).

Hechos observados, sin previsión de citas futuras. Las referencias del AI Overview y los resultados orgánicos llegan con el dominio enmascarado por una redirección de `google.com`; las fuentes se anotan por el nombre que devuelve la API y, entre paréntesis, el sitio que la misma respuesta muestra para ese nombre en los resultados orgánicos (sin paréntesis: la respuesta no lo muestra).

| Palabra clave          | ¿AI Overview?          | ¿Cita nuriaromero.dev?                 | Fuentes referenciadas                                                                                                                                                                 |
| ---------------------- | ---------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| seo para ia            | Sí                     | No                                     | BBVA (bbva.com), La Teva Web (latevaweb.com), BIGSEO (bigseo.com), HubSpot Español (hubspot.es), UNIR, Sysprovider (sysprovider.es), TikTok, YouTube (youtube.com), One.com (one.com) |
| posicionamiento en ia  | Sí, de carga asíncrona | N/D: la respuesta no trae el contenido | N/D: la respuesta no trae las referencias                                                                                                                                             |
| geo posicionamiento ia | Sí, de carga asíncrona | N/D: la respuesta no trae el contenido | N/D: la respuesta no trae las referencias                                                                                                                                             |

Resumen observado: las tres consultas muestran AI Overview en Sevilla (móvil) el 2026-12-22. En «seo para ia», la única con el contenido cargado, nuriaromero.dev no es referencia. En las otras dos no se puede afirmar ni negar la cita: hueco, hace falta una llamada con `load_async_ai_overview` (no se ha hecho: el gasto aprobado eran tres llamadas). Decisión de la dueña (2026-12-22): no repetirlas ahora; se volverá a medir cuando la página suba en los resultados orgánicos. nuriaromero.dev no figura en ningún resultado orgánico de ninguna de las tres respuestas (top 10 consultado). Hueco: citas en ChatGPT y Perplexity, sin sesión atendida de la dueña. No se tocan `seo.rankTracking` ni `seo.geo`.

## Seguimiento de La Rinconada (NRD-747)

| Búsqueda                   | Página asignada               | Posición de partida                                    |
| -------------------------- | ----------------------------- | ------------------------------------------------------ |
| diseño web la rinconada    | /diseno-web-seo-la-rinconada/ | no aparece entre los resultados devueltos (2027-01-01) |
| seo la rinconada           | /diseno-web-seo-la-rinconada/ | no aparece entre los resultados devueltos (2027-01-01) |
| consultor seo la rinconada | /seo-local-sevilla/           | no aparece entre los resultados devueltos (2027-01-01) |

- **Fuente de la posición de partida:** DataForSEO, móvil, Sevilla, 2027-01-01, unos 10 resultados devueltos por búsqueda (`seo/ranks/history.jsonl`). «No aparece» se refiere solo a esos resultados.
- **Objetivo de la medición:** móvil y hasta el puesto 30; la captura del 2027-01-01 solo devolvió unos 10 resultados por búsqueda.
- **Referencia anterior:** el 2026-12-25, en una medición suelta, `/seo-local-sevilla/` estaba en el puesto 18 para «seo la rinconada». No es la posición de partida; sirve para saber que la búsqueda puede perder esa posición al pasar a la página nueva.
- **Publicación:** el día de publicación de la página nueva se anotará en NRD-329 y NRD-796 cuando llegue a producción.
- **Por qué se asignó antes de publicar:** la página de destino de cada búsqueda quedó fijada en la configuración para que el seguimiento semanal no cambiara de definición al publicarse.
- **`keywordOwners`:** NRD-329 añade en `src/data/seo-intents.ts` las filas de las dos búsquedas de la página nueva.

## Validación reproducible

1. Ejecutar `npm run check:seo-14` para comprobar la política local, el allowlist de eventos, la ausencia de GTM no autorizado y el CSP.
2. Ejecutar `npm run build` y servir `dist/` localmente para comprobar que las rutas generan HTML sin secretos ni scripts de GTM.
3. En producción, con consentimiento de prueba, comprobar en DevTools que el `dataLayer` contiene `consent` y que los eventos autorizados no incluyen PII; repetir con rechazo y confirmar ausencia de carga/eventos GA4.
4. En Search Console, inspeccionar home, sitemap, una página de servicio, una página de nicho y un artículo; guardar solo resultados agregados y fecha, no credenciales.
5. Para PSI/CrUX, anotar URL, dispositivo/estrategia, fecha, disponibilidad y si el dato es laboratorio o campo. Un 404 o ausencia de datos es un resultado válido, no un cero.

## Pendientes de la usuaria

Solo lo que todavía requiere a la propietaria o una acción de producción. Lo ya hecho (propiedad de Search Console verificada, `sitemap-index.xml` enviado el 2026-11-14, verificación de consentimiento en producción) consta en las secciones fechadas de arriba.

- **Promoción a producción:** los eventos de conversión (NRD-82) llegan a producción con la próxima promoción de `develop` a `main`. La línea base de clics en reservar empieza ese día; repetir la lectura de GA4 a los 28 días.
- **Eventos clave en GA4:** en la interfaz de GA4 marcar como evento clave `contact_click` (con `contact_method=booking`, y valorar `phone` y `email`), `whatsapp_click` y `form_submit`; `generate_lead` no se usa mientras no se decida.
- **DebugView:** si se quiere confirmación visual, abrir DebugView tras la promoción y comprobar la llegada de `contact_click`, `whatsapp_click` y `form_submit` (los agentes no entran en la interfaz de GA4).
- **Medición mejorada de GA4:** revisar en el flujo web las opciones de medición mejorada; la interacción con formularios envía `form_start` con `form_id` y el identificador y nombre del primer campo, y podría duplicar `form_submit`. Valorar desactivarla y confirmar que encaja con la política de privacidad.
- **Retención de datos de GA4:** confirmar el periodo de retención y que es compatible con la política de privacidad.
- **Comprobación manual en IA:** rellenar la tabla de prompts de ChatGPT y Perplexity de la sección "citación en IA" (fecha, herramienta, dominios citados).
- **Sin verificar por los agentes:** llegada de datos de `page_view` a los informes de GA4 (la Data API todavía no tenía filas el 2026-11-15; repetir la lectura en 24 a 48 horas) y el motivo por el que `ep.page_path` no aparece en las peticiones de eventos.
- **Palabra clave sin captura de rangos:** "diseño tienda online sevilla" figura en la configuración pero no en la captura del 2026-11-13; se medirá en la próxima captura programada.
- **GTM:** autorizar o descartar GTM; mientras no exista la decisión, no se añade container ni se afirma que GTM esté configurado.
