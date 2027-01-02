# Hasta qué puesto mide el seguimiento semanal de posiciones (NRD-801)

Fecha del análisis: 2027-01-02. Datos: la ejecución del 2027-01-01 (21 búsquedas, Sevilla, móvil, español), el [histórico de posiciones](../../seo/ranks/history.jsonl), la captura de Search Console del 2027-01-01 y la documentación pública de DataForSEO.

## Resumen

- La medición pide 30 resultados, pero recibe **10 orgánicos por búsqueda**: solo la primera página de Google.
- Causa: la herramienta que hace la llamada limita el rastreo a una página (`max_crawl_pages` = 1) cuando no se le dice otra cosa, y la medición no se lo dice.
- En la ejecución del 2027-01-01, y mientras no cambie la llamada, «no aparece» significa «no está entre los 10 orgánicos recibidos».
- No se puede corregir en este repositorio ni sin gastar más. Hay una propuesta para team-harness: unos 0,08 USD más por medición de 21 búsquedas. **Falta la decisión de la dueña.**
- No se ha lanzado ninguna consulta de prueba ni de pago, y no se ha modificado ninguna medición guardada.

## 1. Lo pedido y lo recibido (AC1)

Datos de la ejecución del 2027-01-01, sacados de su registro local con un script de un solo uso.

| Búsqueda                                      | Profundidad pedida | `max_crawl_pages` en la llamada    | Orgánicos recibidos | Elementos de la página | Intentos |
| --------------------------------------------- | ------------------ | ---------------------------------- | ------------------- | ---------------------- | -------- |
| seo local sevilla                             | 30                 | no enviado (la herramienta pone 1) | 10                  | 17                     | 1        |
| agencia seo sevilla                           | 30                 | no enviado (la herramienta pone 1) | 10                  | 17                     | 1        |
| posicionamiento web sevilla                   | 30                 | no enviado (la herramienta pone 1) | 10                  | 17                     | 1        |
| consultor seo sevilla                         | 30                 | no enviado (la herramienta pone 1) | 10                  | 17                     | 1        |
| como aparecer en google maps                  | 30                 | no enviado (la herramienta pone 1) | 10                  | 12                     | 1        |
| posicionamiento en ia                         | 30                 | no enviado (la herramienta pone 1) | 10                  | 13                     | 1        |
| seo para ia                                   | 30                 | no enviado (la herramienta pone 1) | 10                  | 13                     | 1        |
| inteligencia artificial para empresas sevilla | 30                 | no enviado (la herramienta pone 1) | 10                  | 12                     | 1        |
| diseño web sevilla                            | 30                 | no enviado (la herramienta pone 1) | 10                  | 18                     | 1        |
| cuanto cuesta una pagina web en sevilla       | 30                 | no enviado (la herramienta pone 1) | 10                  | 13                     | 1        |
| tienda online sevilla                         | 30                 | no enviado (la herramienta pone 1) | 10                  | 17                     | 1        |
| diseño tienda online sevilla                  | 30                 | no enviado (la herramienta pone 1) | 10                  | 17                     | 1        |
| desarrollo de software a medida sevilla       | 30                 | no enviado (la herramienta pone 1) | 10                  | 17                     | 1        |
| que es geo                                    | 30                 | no enviado (la herramienta pone 1) | 10                  | 12                     | 1        |
| diferencia entre seo y sem                    | 30                 | no enviado (la herramienta pone 1) | 10                  | 13                     | 1        |
| precio seo mensual                            | 30                 | no enviado (la herramienta pone 1) | 10                  | 12                     | 1        |
| pagina web restaurante                        | 30                 | no enviado (la herramienta pone 1) | 10                  | 12                     | 1        |
| automatización de procesos sevilla            | 30                 | no enviado (la herramienta pone 1) | 10                  | 16                     | 1        |
| diseño web la rinconada                       | 30                 | no enviado (la herramienta pone 1) | 10                  | 16                     | 2        |
| seo la rinconada                              | 30                 | no enviado (la herramienta pone 1) | 10                  | 14                     | 1        |
| consultor seo la rinconada                    | 30                 | no enviado (la herramienta pone 1) | 10                  | 17                     | 2        |

- «Elementos de la página» es la posición absoluta más alta recibida: cuenta también el mapa, los bloques de preguntas, la respuesta con IA y demás. Todos los elementos vienen marcados como de la página 1.
- La ejecución hizo 23 llamadas: dos búsquedas de La Rinconada fallaron con un error interno de DataForSEO (código 40101) y se repitieron una vez.
- En 18 de las 21 búsquedas hubo resultados orgánicos marcados `from_web` (153 de 210): DataForSEO detectó una página de resultados alterada y los recuperó del modo «Web» de Google. No es la causa del límite, pero conviene tenerlo presente al leer una posición.

### Causa

1. La medición llama a `serp_organic_live_advanced` con `depth: 30` y sin `max_crawl_pages`. Así lo define el agente `rank-tracker` de team-harness 0.50.0.
2. La herramienta instalada, `dataforseo-mcp-server` 2.8.10, declara `max_crawl_pages` con valor por defecto 1 y lo envía a la API.
3. La documentación oficial explica que `max_crawl_pages` limita cuántas páginas se rastrean y que, con valor 1, solo se rastrea la primera aunque `depth` pida más: [qué es `max_crawl_pages`](https://dataforseo.com/help-center/what-is-max-crawl-pages-and-how-does-it-work) (actualizada el 2026-07-01, consultada el 2027-01-02). La [referencia de la API](https://docs.dataforseo.com/v3/serp/google/organic/live/advanced/) añade que cada página trae hasta 10 resultados orgánicos (consultada el 2027-01-02).

Lo observado coincide con lo documentado: ninguna respuesta pasa de la página 1. Esto no se ha comprobado con una consulta nueva que envíe otro valor.

## 2. Search Console frente al histórico (AC2)

Cada búsqueda seguida se cruza (coincidencia exacta del texto) con la ventana de 28 días de la captura del 2027-01-01 que contiene cada medición. La tabla lista los casos en los que la web figuraba en Search Console y el histórico dice «no aparece».

| Búsqueda                                | Ventana de Search Console | Página                         | Posición media | Impresiones | Clics | Mediciones de la ventana   | Histórico  |
| --------------------------------------- | ------------------------- | ------------------------------ | -------------- | ----------- | ----- | -------------------------- | ---------- |
| seo local sevilla                       | 2026-11-04 a 2026-12-01   | `/seo-local-sevilla/`          | 41,1           | 84          | 0     | 11-13, 11-27               | no aparece |
| seo local sevilla                       | 2026-12-02 a 2026-12-29   | `/seo-local-sevilla/`          | 42,3           | 52          | 0     | 12-04, 12-11, 12-22, 12-23 | no aparece |
| consultor seo sevilla                   | 2026-11-04 a 2026-12-01   | `/`                            | 4,3            | 6           | 1     | 11-13, 11-27               | no aparece |
| consultor seo sevilla                   | 2026-12-02 a 2026-12-29   | `/`                            | 18             | 3           | 0     | 12-04, 12-11, 12-22, 12-23 | no aparece |
| diseño web sevilla                      | 2026-11-04 a 2026-12-01   | `/diseno-web-sevilla/`         | 66             | 63          | 0     | 11-13, 11-27               | no aparece |
| diseño tienda online sevilla            | 2026-11-04 a 2026-12-01   | `/diseno-web-sevilla/`         | 20             | 1           | 0     | 11-27                      | no aparece |
| desarrollo de software a medida sevilla | 2026-12-02 a 2026-12-29   | `/desarrollo-software-medida/` | 24             | 1           | 0     | 12-04, 12-11, 12-22, 12-23 | no aparece |
| automatización de procesos sevilla      | 2026-12-02 a 2026-12-29   | `/automatizaciones/`           | 33,2           | 25          | 0     | 12-22, 12-23               | no aparece |

**Es un indicio, no una prueba de error.** Search Console da la media de lo que vio cada persona durante 28 días, sin limitarse a Sevilla ni al móvil; el histórico mide un momento concreto.

- **«consultor seo sevilla»** es el caso más claro: posición media 4,3 con 6 impresiones del 2026-11-04 al 2026-12-01, y vacía en el histórico en esas fechas. Son muy pocas impresiones, y en la ventana siguiente la media es 18.
- Las demás medias son de 18 o peores: encajan con no estar en la primera página. Varias (33, 41, 42 y 66) quedarían también fuera de 30 resultados.
- Las otras 15 búsquedas no tienen ninguna coincidencia: no hay filas de Search Console en una ventana que contenga una medición suya.
- La medición del 2027-01-01 no cabe en ninguna ventana de esa captura (la última termina el 2026-12-29), así que las búsquedas medidas solo ese día no se pueden cruzar.

## 3. Corrección en este repositorio (AC3)

**No se aplica.** La llamada la hace team-harness, no este repositorio, y su configuración `seo.rankTracking` no admite `max_crawl_pages`. Además, rastrear más páginas cuesta más. La medición semanal queda como está.

## 4. Propuesta para team-harness (AC4)

### Cambios

1. El agente `rank-tracker` envía `max_crawl_pages` = `depth` / 10, redondeado hacia arriba (3 con `depth: 30`).
2. Cada línea nueva del histórico guarda los resultados pedidos, las páginas pedidas y los orgánicos recibidos.
3. En la primera medición con el cambio, comprobar cuántos orgánicos llegan. La documentación no deja claro si `depth` cuenta solo los orgánicos o todos los elementos de la página; si cuenta todos, con 30 llegarán menos de 30 orgánicos y habrá que pedir más profundidad, con su coste.

El cambio 2 no cuesta nada en DataForSEO y sirve aunque se decida no ampliar la profundidad.

### Coste

Precios publicados en la [página de precios de la API](https://dataforseo.com/pricing/google-serp/google-organic-serp-api), modo Live, consultada el 2027-01-02: 0,004 USD la primera página (incluye la revisión de resultados alterados) y 0,002 USD cada página adicional.

| Opción                                    | Por búsqueda | Por medición de 21 | 52 mediciones al año |
| ----------------------------------------- | ------------ | ------------------ | -------------------- |
| A. Revisar 3 páginas (unos 30 resultados) | 0,008 USD    | 0,168 USD          | 8,74 USD             |
| B. Seguir con 1 página (unos 10)          | 0,004 USD    | 0,084 USD          | 4,37 USD             |

- A cuesta **0,084 USD más por medición**, unos 4,37 USD al año. Son cifras calculadas: el registro no guarda lo que se cobró.
- Los reintentos pueden sumar coste. Si Google ofrece menos resultados, DataForSEO dice que devuelve la diferencia.
- Las respuestas llegan al agente que mide: las 21 del 2027-01-01 sumaron unos 581 mil caracteres. Con 3 páginas cabe esperar bastante más gasto de tokens del plan; no se ha medido.
- Con la opción B no cambia la llamada, y el informe semanal debe decir «no está en la primera página» en vez de dar a entender que se revisan 30.

### Decisión que necesita la dueña

¿Se amplía la medición semanal a 3 páginas por unos 0,084 USD más cada vez?

- **A (recomendada):** sí. El coste en DataForSEO es pequeño y permite ver posiciones entre la 11 y la 30.
- **B:** no. Se queda en 10 y el informe semanal lo dice.

## 5. Cómo leer las mediciones anteriores (AC5)

Las mediciones ya guardadas no se modifican. Una posición vacía se lee como **«no está entre los resultados recibidos, cuyo número no consta»**: las líneas no guardan cuántos resultados se pidieron ni cuántos llegaron, y ese dato no se puede reconstruir. Los recuentos del apartado 1 son solo de la ejecución del 2027-01-01.

## 6. Consultas de prueba (AC6 y AC7)

No se ha lanzado ninguna consulta de prueba ni de pago para esta investigación. Por eso no hay resultados de prueba que anotar y el histórico no ha recibido ninguna línea.
