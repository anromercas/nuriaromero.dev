---
title: "Cómo aparecer en ChatGPT con tu negocio de Sevilla"
description: "Cómo aparecer en ChatGPT con un negocio de Sevilla: qué comprobar en tu web, qué datos dar, quién más debe hablar de ti y cómo revisarlo cada mes. Sin promesas."
pubDate: 2027-02-02
tags: ["chatgpt", "inteligencia artificial", "negocios"]
cover:
  src: "../../assets/blog/como-aparecer-en-chatgpt.jpg"
  alt: "Sillón vacío en una peluquería de barrio con un ventanal a una calle de Sevilla con naranjos"
draft: true
---

## Respuesta corta

ChatGPT puede nombrar tu negocio si encuentra información clara sobre él: una web que pueda leer, respuestas con datos comprobables y otros sitios que digan lo mismo. Nadie puede asegurarte que lo haga.

## Comprueba que ChatGPT puede leer tu web

Para que ChatGPT muestre tu web en sus búsquedas, no puede estar cerrada a su rastreador, el programa que recorre páginas y lee lo que dicen. Lo puedes comprobar tú desde el navegador.

1. Escribe en el navegador la dirección de tu web seguida de `/robots.txt`, por ejemplo `tudominio.es/robots.txt`. Es un archivo de texto que dice a los rastreadores dónde pueden entrar. Si no existe, ese archivo no bloquea a nadie.
2. Busca `OAI-SearchBot`, el rastreador de búsqueda de ChatGPT. Si no aparece, mira la regla general, la que empieza por `User-agent: *`.
3. Si justo debajo pone `Disallow: /`, tu web está cerrada para él. Pide a quien la lleva que lo cambie.

Así se ve una web cerrada al rastreador de ChatGPT:

```txt
User-agent: OAI-SearchBot
Disallow: /
```

OpenAI documenta que un sitio que bloquea a OAI-SearchBot no se muestra en las respuestas de la búsqueda de ChatGPT, aunque puede aparecer como enlace de navegación. GPTBot es otro rastreador, el que se usa para entrenar sus modelos, y se permite o se bloquea por separado ([página de rastreadores de OpenAI](https://developers.openai.com/api/docs/bots), consultada el 26 de diciembre de 2026).

## Responde claro y con datos comprobables

Escribe en tu web lo que tus clientes preguntan antes de comprarte y contesta en la primera frase, con datos que se puedan comprobar: precio, zona y horario.

1. Apunta las tres preguntas que más te hacen tus clientes por teléfono o por WhatsApp.
2. Contesta cada una en la primera frase de una página de tu web, sin rodeos.
3. Añade en esa respuesta el precio, la zona y el horario, si puedes comprobarlos.

Pongamos que tienes una peluquería en Triana. La misma respuesta puede escribirse de dos formas:

- **Poco claro:** «Ofrecemos los mejores tratamientos para tu cabello.»
- **Claro:** «Cortamos y teñimos el pelo en Triana, de martes a sábado, con cita previa.»

Es buena práctica, no una regla que OpenAI documente en su página de rastreadores. Este trabajo se conoce como GEO; si quieres la definición completa, aquí tienes [qué es el GEO](/blog/que-es-geo-posicionamiento-ia-negocios-sevilla/).

## Describe tu negocio con datos estructurados

Los datos estructurados son un código que el visitante no ve y que describe tu negocio: qué es, dónde está y cuándo abre. No son un requisito para aparecer, pero evitan ambigüedades.

1. Busca un validador público de datos estructurados y pega en él la dirección de tu página de inicio.
2. Mira si la lista incluye tu negocio con su nombre, su dirección y su horario.
3. Si no aparece, o los datos no coinciden con tu web, pide a quien la lleva que los añada o los corrija.

Google dice que los datos estructurados no hacen falta para su búsqueda con IA generativa y que no hay un marcado especial que añadir ([guía de Google sobre funciones de IA](https://developers.google.com/search/docs/appearance/ai-features), consultada el 26 de diciembre de 2026).

## Consigue que otros sitios hablen de ti

Una mención es una página ajena que habla de tu negocio, como un directorio, una asociación o un periódico local. Es buena práctica que todas den los mismos datos que tu web.

1. Busca tu negocio en Google y apunta qué directorios, asociaciones o periódicos locales hablan de ti.
2. Compara en cada uno el nombre, la dirección y el teléfono con los de tu ficha de Google y los de tu web.
3. Corrige los que no coincidan, o pide a ese sitio que lo haga.

Google avisa de que buscar menciones falsas en la web no ayuda tanto como parece ([guía de Google sobre funciones de IA](https://developers.google.com/search/docs/appearance/ai-features), consultada el 26 de diciembre de 2026). Pide solo las que sean reales.

## Comprueba cada mes si ChatGPT te nombra

Una vez al mes, hazle a ChatGPT las mismas preguntas que haría un cliente y apunta qué contesta. Una respuesta suelta dice poco; varias seguidas te enseñan si algo cambia.

1. Abre un chat nuevo en ChatGPT, sin conversaciones anteriores.
2. Haz las mismas tres a cinco preguntas, con las mismas palabras, cada mes.
3. Apunta la fecha, la respuesta y las fuentes que muestre, si las muestra.
4. Compara con el mes anterior y anota qué ha cambiado.

Pongamos que tienes una peluquería en Triana. Estas podrían ser tus preguntas:

- ¿Qué peluquerías hay en Triana para teñirse el pelo?
- ¿Dónde puedo cortarme el pelo en Triana un sábado?
- ¿Qué sabes de [nombre de tu negocio]?

## Qué no depende de ti

No depende de ti qué negocios nombra ChatGPT: la respuesta puede cambiar de un día a otro y de una persona a otra. Nadie puede asegurarte que salgas.

Lo que sí puedes hacer es dar información clara y coherente, y comprobar cada mes qué pasa. Si un mes no te nombra, no significa que lo hayas hecho mal.

## Por dónde empezar

Empieza por comprobar que tu web no está bloqueada y sigue por los textos, que es lo que puedes cambiar tú. Los datos estructurados y las menciones vienen después.

1. Comprueba que tu web no está cerrada a OAI-SearchBot.
2. Reescribe las respuestas que más te piden, con precio, zona y horario.
3. Revisa que tus datos estructurados describen bien tu negocio.
4. Unifica tu nombre, tu dirección y tu teléfono en los sitios que hablan de ti.
5. Empieza tu comprobación mensual con las mismas preguntas.

Si prefieres que lo haga yo, así es [mi servicio de SEO para IA](/seo-para-ia/).

## Preguntas frecuentes

Estas son tres dudas habituales antes de ponerse con ello, con la respuesta corta de cada una.

### ¿Necesito una página web para salir en ChatGPT?

No hay una regla que lo exija, pero sin web propia la información sobre tu negocio depende de lo que digan otros sitios, como tu ficha de Google o los directorios. Con una web propia das tú los datos, con tus palabras, y es lo que esta guía trabaja.

### ¿Sirve lo mismo para Gemini o Perplexity?

En parte. Responder claro, describir tu negocio y cuidar tus menciones son buenas prácticas para cualquier buscador o asistente. La regla del rastreador es la de OpenAI para ChatGPT: cada empresa documenta los suyos, así que mira qué dice cada una.

### ¿Cuánto tarda en notarse un cambio?

OpenAI documenta que un cambio en `robots.txt` puede tardar unas 24 horas en notarse en su búsqueda ([página de rastreadores de OpenAI](https://developers.openai.com/api/docs/bots), consultada el 26 de diciembre de 2026). Para los demás cambios, como los textos o las menciones, no hay un plazo documentado: míralo en tu comprobación mensual.
