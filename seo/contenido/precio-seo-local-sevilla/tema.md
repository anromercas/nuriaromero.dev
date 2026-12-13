# Tema: ¿Cuánto cuesta el SEO local y de qué depende el precio?

- Slug: precio-seo-local-sevilla
- Pregunta: ¿Cuánto cuesta el SEO local y de qué depende el precio?
- Palabra clave: precio seo mensual
- Intención: comercial
- Volumen: 50 búsquedas al mes en España (fuente: Google Ads vía DataForSEO, último mes 2026-11, llamada del 2026-12-13); con picos de 140 en 2025-12 y 2026-03
- Pilar: seo
- Página destino: /seo-local-sevilla/
- Fuentes: historia NRD-438, sección Evidencia (2026-12-05); .claude/state/seo/2026-12-13-NRD-438-calls.md (consultado 2026-12-13); .claude/state/seo/raw/2026-12-13-NRD-438/ (consultado 2026-12-13); src/data/services.ts (`seoLocal.pricing.tiers`, fuente única de los precios de mis planes); src/data/seo-intents.ts (fila de /seo-local-sevilla/ y `keywordOwners`)
- Estado: pendiente de aprobación

## Elección de la consulta principal (D2)

Regla: la variante de precio en español con mayor volumen medido que (a) no contiene ningún término de `keywordOwners` y (b) no es subcadena normalizada de ninguna señal de la fila de /seo-local-sevilla/ (`titleSignal`, `descriptionSignal`, `h1Signal`, `contentSignals`).

Resultado: `precio seo mensual` (50). Es la de mayor volumen medido y pasa (a) y (b).

## Variantes medidas

Volúmenes mensuales (Google Ads, Spain / es, último mes 2026-11, llamada del 2026-12-13):

| Keyword                                            | Volumen  | Regla D2                                                                                                                                    |
| -------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| precio seo mensual                                 | 50       | Pasa (a) y (b): elegida                                                                                                                     |
| precio seo local                                   | 10       | Pasa (a) y (b); menor volumen que la elegida                                                                                                |
| cuanto cobra un seo                                | 10       | Pasa (a) y (b); menor volumen que la elegida                                                                                                |
| precios seo local                                  | sin dato | Sin cifra: Google Ads no la devuelve por debajo de su umbral (no es un 0 medido)                                                            |
| cuanto cuesta el seo local                         | sin dato | Excluida por (b): es subcadena de la señal «Cuánto cuesta el SEO local en Sevilla». Sin cifra                                               |
| cuanto cuesta el seo local en sevilla              | sin dato | Excluida por (b): es la señal «Cuánto cuesta el SEO local en Sevilla» de /seo-local-sevilla/ (y el `keyword` de su H2 de planes). Sin cifra |
| cuanto cobra un seo al mes                         | sin dato | Sin cifra (umbral de Google Ads)                                                                                                            |
| precio seo local sevilla                           | sin dato | Excluida por (a): contiene el término propietario «seo local sevilla». Sin cifra                                                            |
| tarifas seo local                                  | sin dato | Sin cifra (umbral de Google Ads)                                                                                                            |
| cuanto cuesta posicionar un negocio en google maps | sin dato | Sin cifra (umbral de Google Ads)                                                                                                            |

Keywords relacionadas (Labs, Spain / es, 2026-12-13, semilla `precio seo local`): solo devolvió la propia semilla (volumen 10, CPC 6,19, intención commercial); relacionadas: sin dato.

`blog-shortlist.mjs` (solo lectura, con los exportes 01 y 02, fecha 2026-12-13) no cifra el volumen de estas keywords y descarta «¿Cuanto cuesta el seo local en sevilla?» por «Intención con página propietaria: /seo-local-sevilla/ («seo local sevilla»)»; las variantes `precio ...` quedan «Fuera por intención» (sin forma de pregunta). Los volúmenes de esta ficha salen del fichero de llamadas, no del shortlist.

## Evidencia de la historia NRD-438 (ChatGPT, 2026-12-05)

Datos tomados de la sección «Evidencia» de la historia NRD-438; no se han medido de nuevo.

- ChatGPT (`ai_optimization_chat_gpt_scraper`, España, es, búsqueda web forzada, 2026-12-05), con el prompt de comprador «quiero salir en Google Maps con mi negocio en Sevilla, qué consultor de SEO local me recomiendas y cuánto cuesta»: contesta con una tabla de rangos de precio y nombra tres proveedores de Sevilla (uno es gfpublicidad.es, competidor configurado). nuriaromero.dev no aparece.
- Fuentes que cita esa respuesta: un post de precios de docseo.es (2026-05-28) y un listado de ip10.es (2026-09-25), además de las páginas de oferta de mirainess.com, localseoads.com y guillermosuils.com. El mismo patrón se vio en los informes SEO del 2026-12-01, 2026-12-02 y 2026-12-04.
- El precio ya publicado («desde 300 €/mes + IVA» y, para ficha y web, «desde 500 €/mes + IVA») está en el title y la meta de /seo-local-sevilla/ (curl, 2026-12-05) y se lee de `seoLocal` en `src/data/services.ts`.
- Demanda no medida en Labs el 2026-12-05: el valor esperado del post viene de las respuestas de IA, no del volumen.

## Qué ve Google hoy (SERP medido el 2026-12-13, Sevilla, móvil)

- `cuanto cuesta el seo local en sevilla`: 9 orgánicos, guías y páginas de precios nacionales; solo 2 de agencias de Sevilla y ninguno es una guía local de precios en Sevilla. AI Overview presente, pero la API no devuelve su texto (sin dato). PAA (4): ¿Cuánto cobran por hacer una página web en España? / ¿Cuánto cuesta un servicio de SEO? / ¿Cuánto se paga por SEO? / ¿Cuánto cobrar por posicionamiento SEO?
- `precio seo mensual`: 9 orgánicos; AI Overview con texto. PAA (4): ¿Cuánto cuesta una auditoría SEO? / ¿Quién es el mejor SEO de España? / ¿Qué es SEO y qué significa? / ¿Qué es SEO y se paga?
- Los rangos de mercado que muestran esos resultados no se usan en el post (sin rangos de mercado ni precios de terceros).

## Notas para Aprobación 1

- El post no toma «cuánto cuesta el SEO local en Sevilla»: sigue siendo del H2 de planes de /seo-local-sevilla/ (D2). Si prefieres que el post la posea, hace falta antes una historia del PO que renombre ese H2 y esta historia queda en pausa.
- Consecuencia a decidir en Aprobación 2: el título propuesto en el diseño («Precio del SEO local en Sevilla: qué incluye cada plan y de qué depende») no contiene «mensual», y D2 exige que el título contenga todos los tokens de la consulta principal. Hará falta ajustar el título o la consulta; no se decide aquí.
- Volumen bajo (50 al mes, 10 en la siguiente): el valor del post está en responder la pregunta que ya hacen las IA y los clientes, no en el tráfico.
