---
title: "Cómo automatizar los mensajes de WhatsApp de tu negocio"
description: "Qué puedes automatizar en WhatsApp Business por tu cuenta, qué necesita conectarse con tu agenda y qué permiso hace falta. Guía para negocios de Sevilla."
pubDate: 2027-02-16
tags: ["whatsapp", "automatizaciones", "negocios"]
cover:
  src: "../../assets/blog/como-automatizar-mensajes-whatsapp.jpg"
  alt: "Sillón de peluquería vacío junto a una ventana, con tijeras y un peine sobre el mostrador de madera"
---

## Respuesta corta

En la aplicación WhatsApp Business puedes preparar por tu cuenta respuestas guardadas y mensajes de ausencia. Los recordatorios de cita que salen solos desde tu agenda se montan conectando WhatsApp con otra herramienta, como n8n.

## Qué puedes automatizar tú en WhatsApp Business

En la aplicación preparas tú tres cosas: un mensaje de bienvenida, un mensaje de ausencia para cuando estás cerrado y respuestas guardadas, que la aplicación llama «respuestas rápidas».

1. Activa el mensaje de bienvenida, que la aplicación envía sola a quien empieza una conversación con tu negocio.
2. Activa el mensaje de ausencia, que contesta a los mensajes que llegan fuera de tu horario y dice cuándo vuelves.
3. Crea respuestas rápidas, atajos para los mensajes que más repites, como tu horario o tu dirección.

Pongamos que tienes una peluquería en Triana y cierras los lunes. Tu mensaje de ausencia podría decir: «Hoy estamos cerrados. Abrimos mañana a las 10:00. Escríbenos tu duda y te contestamos entonces.»

WhatsApp describe estas funciones en su [página de funciones de WhatsApp Business](https://whatsappbusiness.com/products/business-app-features/) (consultada el 26 de diciembre de 2026).

## Qué necesita conectarse con otra herramienta

Se monta con otra herramienta lo que depende de un dato que está fuera de WhatsApp, como la hora de una cita. n8n es un programa que ejecuta procesos automáticos y se puede conectar con WhatsApp.

Son cosas de este tipo:

- Un recordatorio que sale solo el día antes de la cita.
- Una confirmación en cuanto el cliente reserva.
- Un aviso cuando cambia tu agenda.

n8n ejecuta el proceso entero cada vez que algo lo activa, por ejemplo una cita nueva, y cada pasada completa se llama «ejecución». Su documentación explica que se conecta con WhatsApp Business para enviar mensajes y plantillas, que son mensajes modelo que WhatsApp aprueba antes ([documentación de n8n sobre WhatsApp Business Cloud](https://docs.n8n.io/integrations/builtin/app-nodes/n8n-nodes-base.whatsapp/), consultada el 26 de diciembre de 2026).

La página de funciones de la aplicación no incluye recordatorios ligados a una agenda entre sus funciones ([página de funciones de WhatsApp Business](https://whatsappbusiness.com/products/business-app-features/), consultada el 26 de diciembre de 2026).

## Qué exige la conexión oficial de WhatsApp

Para escribir tú primero, la conexión oficial pide el permiso del cliente y una plantilla, un mensaje modelo que WhatsApp aprueba antes. Si te escribe él, puedes contestarle sin plantilla durante 24 horas.

- **Permiso:** solo puedes escribir a quien te dio su número y confirmó que quiere recibir tus mensajes.
- **Plantilla aprobada:** empiezas la conversación con una plantilla que WhatsApp haya aprobado.
- **24 horas:** cuando el cliente te escribe se abre un intervalo de 24 horas en el que contestas sin plantilla, y se renueva con cada mensaje suyo.
- **Privacidad:** tienes que mantener una política de privacidad publicada.

Si usas respuestas automáticas, WhatsApp pide ofrecer siempre una vía clara hasta una persona: un chat con alguien de tu equipo, un teléfono, un correo o un formulario. Las plantillas y las 24 horas figuran en las condiciones específicas de la plataforma de WhatsApp Business ([política de mensajes de WhatsApp Business](https://whatsappbusiness.com/es-la/policy/), con última actualización el 23 de septiembre de 2026, consultada el 26 de diciembre de 2026).

## Por qué no conviene enviar mensajes masivos sin permiso

No conviene porque la ley española pide permiso previo para enviar publicidad por mensaje, con una excepción para quien ya es cliente, y porque WhatsApp puede limitar o retirar tu acceso.

El artículo 21 de la Ley 34/2002 prohíbe enviar comunicaciones publicitarias o promocionales por correo electrónico u otro medio de comunicación electrónica equivalente que el destinatario no haya solicitado o autorizado expresamente. La excepción es una relación contractual previa: puedes usar sus datos de contacto, obtenidos de forma lícita, para ofrecerle productos o servicios tuyos similares a los que contrató, y en cada mensaje debes darle una forma sencilla y gratuita de decir que no quiere más ([Ley 34/2002 en el BOE](https://www.boe.es/buscar/act.php?id=BOE-A-2002-13758), texto en vigor desde el 11 de mayo de 2014, consultado el 26 de diciembre de 2026).

Esta guía cuenta lo que dice el artículo y no es asesoramiento legal: si dudas de tu caso, consúltalo con un profesional. Por su parte, WhatsApp pide respetar las solicitudes de baja, también las que llegan fuera de WhatsApp, y puede limitar o retirar tu acceso si incumples su política ([política de mensajes de WhatsApp Business](https://whatsappbusiness.com/es-la/policy/), consultada el 26 de diciembre de 2026).

## Recordatorios de cita: qué permiso necesitas y qué no escribir

WhatsApp pide que el cliente haya aceptado recibir tus mensajes. En el recordatorio escribe solo el día, la hora y el lugar, y deja fuera cualquier dato de salud.

La política de WhatsApp exige que la persona te haya dado su número y su permiso, y pide no enviar ni solicitar información de salud si la normativa lo prohíbe ([política de mensajes de WhatsApp Business](https://whatsappbusiness.com/es-la/policy/), consultada el 26 de diciembre de 2026). El Reglamento europeo de protección de datos trata los datos de salud como una categoría especial ([Reglamento (UE) 2016/679, artículo 9](https://www.boe.es/buscar/doc.php?id=DOUE-L-2016-80807), consultado el 26 de diciembre de 2026).

La guía de la AEPD, la agencia española de protección de datos, está escrita para profesionales sanitarios. Dice que un centro puede recordar una cita al teléfono que el paciente facilitó, también con un mensaje instantáneo, si llega solo a esa persona y lleva la mínima información necesaria, ofreciendo siempre otros medios de contacto ([guía de la AEPD para profesionales del sector sanitario](https://www.aepd.es/guias/guia-profesionales-sector-sanitario.pdf), revisada en octubre de 2024, consultada el 26 de diciembre de 2026).

Para otros sectores esta guía no da una regla, porque no he encontrado una fuente oficial que la dé. Por prudencia, escribe también lo mínimo.

Pongamos que tienes una clínica dental en Nervión. Compara estos dos recordatorios:

- **Con datos de más:** «Te recordamos tu revisión de la infección de muela, el martes a las 10:30.»
- **Con lo justo:** «Te recordamos tu cita del martes a las 10:30 en [dirección]. Si no puedes venir, llámanos al [teléfono].»

## Cuánto cobran WhatsApp y las herramientas

WhatsApp cobra a la empresa por mensaje entregado desde la conexión oficial, según el tipo de mensaje y el país. n8n cobra su versión en la nube por ejecuciones, las veces que se pone en marcha un proceso.

- **WhatsApp:** cobra por cada mensaje entregado, no enviado, según su categoría (marketing, utilidad, autenticación y servicio) y el país, y no cobra los mensajes de servicio, que son las respuestas dentro de las 24 horas ([precios de la plataforma de WhatsApp Business](https://whatsappbusiness.com/products/platform-pricing/), consultados el 26 de diciembre de 2026).
- **n8n:** cobra su versión en la nube por ejecuciones al mes y ofrece también una Community Edition, que instalas tú en tu propio servidor ([precios de n8n](https://n8n.io/pricing/), consultados el 26 de diciembre de 2026).
- **Make:** cobra por créditos, que gastan las acciones de cada automatización; tiene un plan gratuito con un cupo mensual y planes de pago cuyo precio sube con los créditos contratados ([precios de Make](https://www.make.com/pricing), consultados el 27 de diciembre de 2026).

Las tarifas cambian y dependen del país, por eso aquí no escribo importes: mira cada página el día que vayas a decidir.

## Por dónde empezar

Empieza por los mensajes que puedes preparar tú en la aplicación y deja la conexión con otra herramienta para lo que depende de tu agenda.

1. Activa el mensaje de bienvenida y el de ausencia.
2. Crea respuestas rápidas para las preguntas que más te repiten.
3. Apunta qué mensajes dependen de tu agenda, como los recordatorios de cita.
4. Pide permiso a tus clientes antes de escribirles tú primero.
5. Decide si conectas otra herramienta para esos mensajes.

Cada automatización cuesta desde 149 € + IVA. Ese precio no incluye lo que cobran WhatsApp y las herramientas por su uso: lo pagas tú aparte. Si prefieres que la monte yo, así son mis [automatizaciones para tu negocio](/automatizaciones/).

## Preguntas frecuentes

Estas son tres dudas habituales antes de automatizar los mensajes de WhatsApp, con la respuesta corta de cada una.

### ¿Es lo mismo que poner una IA a contestar?

No. Un mensaje automático sigue reglas fijas y envía siempre el texto que tú escribiste; una inteligencia artificial (IA) interpreta la pregunta y redacta la respuesta en cada caso.

### ¿Puedo escribir primero a un cliente?

Con su permiso y una plantilla aprobada, sí. Si no los tienes, espera a que te escriba él y contesta dentro de las 24 horas siguientes a su último mensaje ([política de mensajes de WhatsApp Business](https://whatsappbusiness.com/es-la/policy/), consultada el 26 de diciembre de 2026).

### ¿Qué pasa si el cliente contesta al recordatorio?

Su respuesta abre un intervalo de 24 horas en el que puedes contestarle sin plantilla, y se renueva con cada mensaje suyo ([política de mensajes de WhatsApp Business](https://whatsappbusiness.com/es-la/policy/), consultada el 26 de diciembre de 2026).
