# Textos sobre plazos, presupuesto, cambios, hosting y WordPress

Estado: pendiente de la aprobación de la dueña

Este documento reúne las frases publicadas que contradicen lo que decidiste el 2026-12-29 y el texto propuesto para cada una (NRD-816). Nada del sitio cambia hasta que lo apruebes (NRD-794).

**Cómo responder:** aprueba o corrige por número. Por ejemplo: «apruebo T1 a T6; T7, cambia esto por esto otro». Los textos de los posts publicados (T11 a T18) necesitan además su aprobación de publicación. Los de las páginas de nicho (T19 a T22) son de páginas aparcadas: puedes aprobarlos, corregirlos o dejarlos para cuando las reabras.

## La decisión del 2026-12-29

Copiada de la tabla de NRD-794.

| Tema | La web dice hoy | Lo que dice Nuria |
| --- | --- | --- |
| Plazo | «2 a 4 semanas» para cualquier web | Desde que tiene todo el contenido: una landing, 24 o 48 horas; una web de 5 páginas, una o dos semanas como mucho |
| Precio | «En 30 minutos vemos tu caso, qué te conviene hacer primero y cuánto costaría» (Sobre mí) | En la llamada se ve el caso y qué conviene hacer. El presupuesto llega después, en menos de 24 horas laborables |
| Después del mes de soporte | Los cambios o páginas nuevas van con presupuesto aparte | Para ampliar la web y llegar a más clientes, el plan SEO Local Pro |
| Hosting | «El dominio y el hosting los pagas tú» | El dominio lo paga el cliente. Una web a medida se puede subir a un hosting gratuito; WordPress necesita uno de pago |
| WordPress o a medida | A medida carga más rápido; WordPress compensa si se publica muy a menudo | Depende del cliente: WordPress si ya lo conoce o si él o su equipo van a hacer los cambios. A medida se puede añadir un panel para publicar |

Ningún texto propuesto dice que el hosting sea gratuito: no se ha podido confirmar con las condiciones oficiales (ver [Hosting gratuito](#hosting-gratuito)).

## Textos propuestos: páginas en foco

### T1. Plazo, paso «Publicación»

- Página: `/diseno-web-sevilla/`
- Fichero: `src/data/services.ts`
- Símbolo: `disenoWeb.process`, paso «Publicación»

Texto actual:

> En 2 a 4 semanas desde que tengo los contenidos, la web está publicada.

Texto propuesto:

> Desde que tengo todo el contenido, publico una landing en 24 o 48 horas y una web de hasta 5 páginas en una o dos semanas como mucho.

### T2. Plazo, pregunta «¿Cuánto se tarda en hacer una web?»

- Página: `/diseno-web-sevilla/`
- Fichero: `src/data/services.ts`
- Símbolo: `disenoWeb.faqs`

Texto actual:

> Una web de negocio suele estar lista en 2 a 4 semanas desde que tengo los contenidos: textos, fotos y logo.

Texto propuesto:

> Desde que tengo todo el contenido (textos, fotos y logo), una landing está lista en 24 o 48 horas y una web de hasta 5 páginas, en una o dos semanas como mucho.

### T3. Plazo, respuesta que abre las preguntas frecuentes

- Página: `/diseno-web-sevilla/`
- Fichero: `src/pages/diseno-web-sevilla.astro`
- Símbolo: `SeoLocalFaq`, propiedad `answer`

Texto actual:

> Una web de negocio suele estar lista en 2 a 4 semanas desde que tengo tus textos, fotos y logo.

Texto propuesto:

> Desde que tengo tus textos, fotos y logo, una landing está lista en 24 o 48 horas y una web de hasta 5 páginas, en una o dos semanas como mucho.

### T4. Plazo, pregunta «¿Cuánto se tarda?»

- Página: `/contacto/`
- Fichero: `src/data/page-faqs.ts`
- Símbolo: `contactFaqs`

Texto actual:

> Una web de negocio local suele estar lista en 2 a 4 semanas desde que tengo todos los contenidos. Si me escribes, te respondo en menos de 24 horas laborables, y el plazo exacto de tu proyecto se cierra en la propuesta.

Texto propuesto:

> Desde que tengo todo el contenido, una landing está lista en 24 o 48 horas y una web de hasta 5 páginas, en una o dos semanas como mucho. Si me escribes, te respondo en menos de 24 horas laborables, y el plazo exacto de tu proyecto se cierra en la propuesta.

### T5. Presupuesto, cierre de Sobre mí

- Página: `/sobre-mi/`
- Fichero: `src/pages/sobre-mi.astro`
- Símbolo: `SeoLocalClosing`, propiedad `text`

Texto actual:

> En 30 minutos vemos tu caso, qué te conviene hacer primero y cuánto costaría. Si no soy la persona adecuada para lo que necesitas, te lo digo en la misma llamada.

Texto propuesto:

> En 30 minutos vemos tu caso y qué te conviene hacer primero. El presupuesto te llega después, en menos de 24 horas laborables. Si no soy la persona adecuada para lo que necesitas, te lo digo en la misma llamada.

### T6. Después del soporte, pregunta «¿Qué pasa cuando termina el mes de soporte?»

- Página: `/diseno-web-sevilla/`
- Fichero: `src/data/services.ts`
- Símbolo: `disenoWeb.faqs`

Texto actual:

> La web sigue publicada y sigue siendo tuya: no depende de que sigas conmigo. Si más adelante necesitas cambios o una página nueva, te los preparo con presupuesto aparte y precio cerrado.

Texto propuesto:

> La web sigue publicada y sigue siendo tuya: no depende de que sigas conmigo. Si más adelante quieres ampliarla para llegar a más clientes, tienes el plan SEO Local Pro.

### T7. Después de publicar, paso «Seguimiento después de publicar»

- Página: `/sobre-mi/`
- Fichero: `src/pages/sobre-mi.astro`
- Símbolo: `steps`, paso «Seguimiento después de publicar»

Texto actual:

> Cuando todo está en marcha, sigo a tu lado para dudas, cambios y mejoras. Si tu negocio crece, ampliamos por fases, y cada fase llega con su propio precio cerrado antes de empezar.

Texto propuesto:

> Cuando todo está en marcha, sigo a tu lado para dudas, cambios y mejoras. Si tienes una web de negocio y quieres ampliarla para llegar a más clientes, está el plan SEO Local Pro. En el resto de proyectos, ampliamos por fases, y cada fase llega con su propio precio cerrado antes de empezar.

### T8. Hosting, pregunta «¿Cuánto cuesta hacer una página web?»

- Página: `/diseno-web-sevilla/`
- Fichero: `src/data/services.ts`
- Símbolo: `disenoWeb.faqs`

Texto actual:

> El dominio y el hosting los pagas tú directamente.

Texto propuesto:

> El dominio lo pagas tú directamente. El coste del hosting depende de cómo sea la web: con WordPress necesitas uno de pago, y lo pagas tú.

### T9. Hosting, «La web es tuya»

- Página: `/diseno-web-sevilla/`
- Fichero: `src/pages/diseno-web-sevilla.astro`
- Símbolo: `programmerItems`, punto «La web es tuya.»

Texto actual:

> Configuro el dominio y el hosting a tu nombre, los pagas tú directamente y te doy todos los accesos. Si un día quieres cambiar de profesional, te llevas tu web sin pedir permiso a nadie.

Texto propuesto:

> Configuro el dominio y el hosting a tu nombre y te doy todos los accesos. El dominio lo pagas tú y, si el hosting es de pago, también. Si un día quieres cambiar de profesional, te llevas tu web sin pedir permiso a nadie.

### T10. WordPress o a medida, primer párrafo de la respuesta

- Página: `/diseno-web-sevilla/`
- Fichero: `src/data/services.ts`
- Símbolo: `disenoWeb.faqs`, pregunta «¿WordPress o web a medida?»

El segundo párrafo de la respuesta (los planes sin panel de edición) no cambia.

Texto actual:

> Depende de lo que vayas a hacer con ella: trabajo con las dos. Una web a medida carga más rápido; WordPress, un gestor de contenidos, compensa si vas a publicar muy a menudo.

Texto propuesto:

> Depende de ti: trabajo con las dos. WordPress, un gestor de contenidos, te encaja si ya lo conoces o si tú o tu equipo vais a hacer los cambios, y necesita un hosting de pago, que pagas tú. A una web a medida se le puede añadir un panel para publicar.

## Textos propuestos: posts publicados

Necesitan su propia aprobación de publicación. Todos son del post `/blog/cuanto-cuesta-una-pagina-web-en-sevilla/`, fichero `src/content/blog/cuanto-cuesta-una-pagina-web-en-sevilla.md`.

### T11. Hosting, debajo de la tabla de tarifas

- Página: `/blog/cuanto-cuesta-una-pagina-web-en-sevilla/`
- Fichero: `src/content/blog/cuanto-cuesta-una-pagina-web-en-sevilla.md`
- Apartado: «Respuesta corta»

Texto actual:

> El dominio y el hosting los pagas tú directamente, a tu nombre.

Texto propuesto:

> El dominio lo pagas tú directamente, a tu nombre. El coste del hosting depende de cómo sea la web: con WordPress necesitas uno de pago, y lo pagas tú.

### T12. Hosting, explicación del esquema de gastos

- Página: `/blog/cuanto-cuesta-una-pagina-web-en-sevilla/`
- Fichero: `src/content/blog/cuanto-cuesta-una-pagina-web-en-sevilla.md`
- Apartado: «¿Qué hace variar el presupuesto de una web?»

Texto actual:

> Cada año se renuevan dos: el dominio y el hosting, y el mantenimiento.

Texto propuesto:

> Cada año se renueva el dominio y, según cómo sea la web, también el hosting; a eso se suma el mantenimiento, si lo tienes.

### T13. Hosting, gastos de cada año

- Página: `/blog/cuanto-cuesta-una-pagina-web-en-sevilla/`
- Fichero: `src/content/blog/cuanto-cuesta-una-pagina-web-en-sevilla.md`
- Apartado: «¿Qué gastos se pagan cada año?»

Texto actual:

> El dominio y el hosting los pagas al proveedor, a tu nombre y cada año. No pongo aquí su cuota porque depende del proveedor que elijas y cambia con el tiempo; lo que sí te pido es que lo tengas a tu nombre.

Texto propuesto:

> El dominio lo pagas al proveedor, a tu nombre y cada año. El coste del hosting depende de cómo sea la web: con WordPress necesitas uno de pago, y lo pagas tú. No pongo aquí las cuotas porque dependen del proveedor que elijas y cambian con el tiempo; lo que sí te pido es que lo tengas todo a tu nombre.

### T14. Después del soporte, gastos de cada año

- Página: `/blog/cuanto-cuesta-una-pagina-web-en-sevilla/`
- Fichero: `src/content/blog/cuanto-cuesta-una-pagina-web-en-sevilla.md`
- Apartado: «¿Qué gastos se pagan cada año?»

Texto actual:

> El mantenimiento (actualizar la web y resolver dudas después del primer mes de soporte) se presupuesta aparte, según lo que necesites.

Texto propuesto:

> El mantenimiento (actualizar la web y resolver dudas después del primer mes de soporte) se presupuesta aparte, según lo que necesites. Para ampliar la web y llegar a más clientes tienes el plan SEO Local Pro, que es opcional y mensual.

### T15. Después del soporte, fila de la tabla del ejemplo

- Página: `/blog/cuanto-cuesta-una-pagina-web-en-sevilla/`
- Fichero: `src/content/blog/cuanto-cuesta-una-pagina-web-en-sevilla.md`
- Apartado: «Un ejemplo: la web de una peluquería de Triana, partida a partida»

Texto actual:

> | Mantenimiento después del primer mes de soporte | Se presupuesta aparte              |

Texto propuesto:

> | Mantenimiento después del primer mes de soporte | Se presupuesta aparte |
>
> | Ampliar la web para llegar a más clientes (opcional) | Plan SEO Local Pro, mensual |

### T16. Hosting, fila y cierre de la tabla del ejemplo

- Página: `/blog/cuanto-cuesta-una-pagina-web-en-sevilla/`
- Fichero: `src/content/blog/cuanto-cuesta-una-pagina-web-en-sevilla.md`
- Apartado: «Un ejemplo: la web de una peluquería de Triana, partida a partida»

Son dos fragmentos que se aprueban juntos.

Texto actual (fila de la tabla):

> | Cuota del dominio y del hosting                 | Lo pagas al proveedor, a tu nombre |

Texto propuesto (fila de la tabla):

> | Cuota del dominio y, si es de pago, del hosting | La pagas al proveedor, a tu nombre |

Texto actual (frase bajo la tabla):

> el dominio y el hosting los pagas directamente al proveedor.

Texto propuesto (frase bajo la tabla):

> el dominio y, si es de pago, el hosting los pagas directamente al proveedor.

### T17. Hosting, pregunta «¿Cuánto cuesta subir una página web?»

- Página: `/blog/cuanto-cuesta-una-pagina-web-en-sevilla/`
- Fichero: `src/content/blog/cuanto-cuesta-una-pagina-web-en-sevilla.md`
- Apartado: «¿Cuánto cuesta subir una página web?»

Texto actual:

> Subir una web a internet obliga a pagar cada año el dominio y el hosting al proveedor, a tu nombre. No pongo cifra porque cambia según el proveedor y el plan que elijas.

Texto propuesto:

> Para tener una web en internet pagas cada año el dominio, a tu nombre. El coste del hosting depende de cómo sea la web: con WordPress necesitas uno de pago, y lo pagas tú. No pongo cifra porque cambia según el proveedor y el plan que elijas.

### T18. Plazo, pregunta «¿Es necesario pagar para tener una página web?»

- Página: `/blog/cuanto-cuesta-una-pagina-web-en-sevilla/`
- Fichero: `src/content/blog/cuanto-cuesta-una-pagina-web-en-sevilla.md`
- Apartado: «¿Es necesario pagar para tener una página web?»

Texto actual:

> El plazo habitual es de 2 a 4 semanas desde que tengo los contenidos.

Texto propuesto:

> Desde que tengo todo el contenido, una landing está lista en 24 o 48 horas y una web de hasta 5 páginas, en una o dos semanas como mucho.

## Textos propuestos: páginas de nicho (aparcadas)

### T19. Hosting, web para restaurantes

- Página: `/web-para-restaurantes-sevilla/`
- Fichero: `src/data/niches.ts`
- Símbolo: `restaurantes.faqs`, pregunta del precio

Texto actual:

> e incluye la creación y configuración del dominio y el hosting (su coste corre por tu cuenta, porque quedan a tu nombre).

Texto propuesto:

> e incluye la creación y configuración del dominio y el hosting (quedan a tu nombre; el dominio lo pagas tú y, si el hosting es de pago, también).

### T20. Hosting, web para clínicas

- Página: `/web-para-clinicas-sevilla/`
- Fichero: `src/data/niches.ts`
- Símbolo: `clinicas.faqs`, pregunta del precio

Texto actual:

> parte de 399 €, e incluye la creación y configuración del dominio y el hosting (su coste corre por tu cuenta, porque quedan a tu nombre). El precio se cierra por escrito antes de empezar, así que sabes exactamente en qué se traduce esa cifra.

Texto propuesto:

> parte de 399 €, e incluye la creación y configuración del dominio y el hosting (quedan a tu nombre; el dominio lo pagas tú y, si el hosting es de pago, también). El precio se cierra por escrito antes de empezar, así que sabes exactamente en qué se traduce esa cifra.

### T21. Hosting, web para comercios

- Página: `/web-para-comercios-sevilla/`
- Fichero: `src/data/niches.ts`
- Símbolo: `comercios.faqs`, pregunta del precio (solo la web de catálogo, no la tienda online)

Texto actual:

> Una web de catálogo (fotos, precios y encargos por WhatsApp) parte de 399 €, e incluye la creación y configuración del dominio y el hosting (su coste corre por tu cuenta, porque quedan a tu nombre).

Texto propuesto:

> Una web de catálogo (fotos, precios y encargos por WhatsApp) parte de 399 €, e incluye la creación y configuración del dominio y el hosting (quedan a tu nombre; el dominio lo pagas tú y, si el hosting es de pago, también).

### T22. Hosting, web para despachos y gestorías

- Página: `/web-para-abogados-gestorias-sevilla/`
- Fichero: `src/data/niches.ts`
- Símbolo: `profesionales.faqs`, pregunta del precio

Texto actual:

> e incluye la creación y configuración del dominio y el hosting (su coste corre por tu cuenta, porque quedan a tu nombre), con presupuesto cerrado por escrito antes de empezar.

Texto propuesto:

> e incluye la creación y configuración del dominio y el hosting (quedan a tu nombre; el dominio lo pagas tú y, si el hosting es de pago, también), con presupuesto cerrado por escrito antes de empezar.

## Hosting gratuito

**Resultado: no se ha podido confirmar.** En las condiciones oficiales consultadas, ningún proveedor dice de forma expresa que su plan gratuito admite la web de un negocio. Por eso no se propone la frase «una web a medida se puede subir a un hosting gratuito».

Fecha de consulta de todas las páginas: 2027-01-02.

| Proveedor | Condiciones oficiales | Qué dicen de las webs de negocios |
| --- | --- | --- |
| Netlify | [Acuerdo de suscripción](https://www.netlify.com/legal/self-serve-subscription-agreement/) (actualizado el 2026-12-11) y [uso aceptable](https://www.netlify.com/legal/acceptable-use-policy/) (2026-11-04) | No he encontrado ni una prohibición del uso comercial en el plan gratuito ni una frase que lo admita. El acuerdo permite que lo acepte una empresa. Netlify puede cambiar o retirar el plan gratuito, y quitar un sitio, en cualquier momento (apartado 5.1) |
| Cloudflare | [Acuerdo de suscripción](https://www.cloudflare.com/terms/) | No he encontrado ni una prohibición del uso comercial ni una frase que lo admita. En los servicios gratuitos no permite recoger ni tratar datos de tarjetas de crédito |
| Vercel | [Condiciones del servicio](https://vercel.com/legal/terms) (actualizadas el 2026-10-19) | **No lo admite:** el plan gratuito (Hobby) es solo «for your personal or non-commercial use» |
| GitHub Pages | [Límites de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) | **No lo admite** como alojamiento gratuito para llevar un negocio online, una tienda o una web dirigida sobre todo a transacciones comerciales |

Ojo: un informe de cliente ya publicado (`public/informes/centro-amara-9a50b0fdb3cb/index.html`, fechado el 2026-09-29) afirma que Netlify ofrece un plan gratuito, sin cuota mensual, para la web de un centro de psicología. No es una condición oficial del proveedor, así que no cambia el resultado de arriba; conviene que decidas si ese informe se revisa.

Si quieres que la web diga que el hosting puede ser gratuito, hace falta que elijas proveedor y que él lo confirme por escrito (por ejemplo, preguntando a Netlify o a Cloudflare). Con esa confirmación se redactaría la frase.

## Frases revisadas que no cambian

| Dónde | Frase o bloque | Motivo |
| --- | --- | --- |
| `src/data/store-offer.ts` | «El hosting y el dominio quedan a tu nombre y los pagas tú.» y el resto de opciones de tienda | Tiendas online: la decisión no habla de ellas |
| `src/data/services.ts`, `tiendaOnline` | Precio, lo que se presupuesta aparte, cuota de Shopify y requisitos | Tiendas online: la decisión no habla de ellas |
| `/tienda-online-sevilla/` | «Te conviene WooCommerce si usas WordPress…» y el mes de soporte | Tiendas online: la decisión no habla de ellas |
| `src/data/services.ts`, `desarrolloSoftware` | «Tras la primera reunión te doy un presupuesto cerrado por fases.» y las fases | Software: la decisión no habla de él |
| `src/data/services.ts`, `inteligenciaArtificial` | «El piloto con tus datos tarda de 1 a 2 semanas» | Chatbots: la decisión no habla de ellos |
| `src/data/services.ts`, `disenoWeb` | «Dominio y hosting a tu nombre» y «Creación y configuración del dominio y hosting» | No dicen quién paga ni cuánto |
| `src/data/services.ts`, `disenoWeb` | «Propuesta con precio cerrado» y las llamadas a pedirla | No dicen que el presupuesto se dé en la llamada |
| `src/data/niches.ts` | Pasos de propuesta o presupuesto y los paneles de edición | No dan plazo ni contradicen la decisión |
| `/contacto/` | «te respondo con una propuesta clara y sin compromiso» | No dice que el presupuesto se dé en la llamada |
| `/` | Pasos «Me cuentas tu caso» y «Propuesta por escrito» | Coinciden con la decisión |
| Post del precio, alt y texto del esquema | «los gastos de cada año (dominio y hosting, y mantenimiento)» | Nombra tipos de gasto, sin decir que todas las webs los tengan; si apruebas T12, puedes pedir que se ajuste también |
| Post del precio | «una web suele tener costes que se repiten…» y «lo que se renueva cada año es la cuota del proveedor» | Son genéricas y no dicen que el hosting sea siempre de pago |
| Post del precio | «dominio y hosting a tu nombre» (lista, preguntas y cierre) | Habla de propiedad, no de coste |
| Post de restaurantes | «Dominio, alojamiento y mantenimiento» | Enumera lo que puede costar una web propia |
| `public/llms.txt` | Entradas de contacto, SEO, software, tiendas y blog | No dan plazos ni condiciones de hosting |
| Posts de SEO, Google Maps y WhatsApp | Menciones a plazos, semanas u horas | No hablan del plazo de una web |

## Dudas que la decisión no resuelve

- **Hosting gratuito:** qué proveedor, y si te vale su confirmación por escrito.
- **Quién paga un hosting de pago:** tu tabla dice que el dominio lo paga el cliente y que WordPress necesita un hosting de pago, pero no quién lo paga. Las frases publicadas hoy dicen que lo paga el cliente, y T8 a T11, T13, T16, T17 y T19 a T22 lo mantienen salvo que digas otra cosa. La decisión es tuya.
- **Mantenimiento y cambios sueltos después del soporte:** la decisión habla de ampliar la web (plan SEO Local Pro), no del mantenimiento ni de un cambio puntual. En el post, T14 y T15 mantienen lo publicado hoy (el mantenimiento se presupuesta aparte) y añaden SEO Local Pro como opción mensual; en T15 la fila actual se queda y se suma otra. T6 no menciona los cambios puntuales. Dime si el mantenimiento se sigue presupuestando aparte.
- **Sobre mí:** esa página habla de todos tus servicios. Con T5, el plazo de 24 horas laborables para el presupuesto se lee también para tiendas y software; si solo vale para webs, dilo. T7 limita SEO Local Pro a las webs de negocio y deja las fases para el resto de proyectos.
- **Otras webs:** no hay plazo para una web de más de 5 páginas o con reservas.
