# Cómo funciona el bot (explicado simple)

Esta guía es para explicárselo a cualquier persona, sepa o no de programación.

## La idea

Mercado Libre tiene millones de publicaciones y las ofertas cambian todos los días. Revisarlas a mano cansa.
Este bot es un **ayudante en Telegram**: le decís qué buscás y cuánto querés gastar, y te trae las publicaciones con **más descuento**. Si querés, **te avisa solo todas las mañanas**.

## Qué ve la persona que lo usa

1. Abre el bot en Telegram y escribe, por ejemplo: `notebook | hasta 800k`.
2. El bot contesta con una lista de hasta 8 ofertas:
   - nombre del producto (tocándolo se abre en Mercado Libre),
   - precio actual, precio anterior tachado y **% de descuento**,
   - si tiene envío gratis.
3. Abajo aparece un botón **«🔔 Avisarme todos los días»**.
4. Si lo toca, desde el día siguiente, **a las 9 de la mañana**, le llega la lista actualizada. Lo que no estaba el día anterior aparece marcado con 🆕.
5. Si además escribió su mail (`/alerta nombre@gmail.com`), le llega también por correo.
6. Con `/alertas` ve sus avisos y con `/borrar 1` los saca.

## Cómo piensa el bot por dentro

```mermaid
flowchart LR
    P[Persona en Telegram] -->|"notebook | hasta 800k"| B[Bot]
    B -->|1. Entiende el pedido| B
    B -->|2. Pregunta| ML[(Mercado Libre)]
    ML -->|publicaciones| B
    B -->|3. Ordena por descuento| B
    B -->|4. Contesta la lista| P
    B -.->|si pide alerta| A[(Alertas guardadas)]
    R[Reloj: todos los días 9:00] -.-> A
    A -.->|repite la búsqueda| ML
    A -.->|manda lista| P
    A -.->|y mail, si hay| M[Correo]
```

Paso a paso:

1. **Entiende lo que escribiste.** Separa el producto, el precio y el país. Sabe que «500k», «500 mil» y «500.000» son lo mismo, que «1,5m» es un millón y medio y que «uy» es Uruguay.
2. **Le pregunta a Mercado Libre.** Busca en este orden:
   1. las **ofertas del día**;
   2. si no hay, cualquier publicación **con descuento**;
   3. si tampoco hay, las **más baratas**, y avisa que no son ofertas.
3. **Ordena** de mayor a menor descuento.
4. **Te contesta** con la lista y el botón para crear la alerta.

## ¿De dónde saca los datos?

De la **API oficial de Mercado Libre**, que es la puerta que Mercado Libre ofrece a los programas para consultar publicaciones.
Desde 2025, Mercado Libre pide que cada programa se **identifique** con una «app» registrada (como un carnet). Sin ese carnet, no contesta.

Por eso el bot tiene dos modos:

| Modo | Cuándo | Qué muestra |
|---|---|---|
| **Demo** | No hay carnet (credenciales) cargado | Productos y precios **de ejemplo**, avisando que no son reales. Sirve para mostrar el bot. |
| **Real** | Hay credenciales de una app de Mercado Libre | Ofertas reales del momento |

## ¿Dónde se guardan las alertas?

En un archivo del servidor (o en una base de datos MongoDB si se configura). Se guarda: quién la pidió (el chat de Telegram), qué buscó, el mail si lo dio y qué ofertas se le mandaron la última vez (para marcar las nuevas).

## Lo que NO hace (todavía)

- No compra ni reserva nada: solo muestra y linkea.
- No sigue el precio de **una** publicación puntual (por ejemplo «avisame si este iPhone baja de $X»). Está en la lista de ideas, en [CAMBIOS.md](CAMBIOS.md).
- No funciona por WhatsApp, solo por Telegram.

## Glosario rápido

| Palabra | Qué es |
|---|---|
| **Bot** | Programa que contesta mensajes solo |
| **Telegram** | App de mensajería, como WhatsApp, que permite bots fácilmente |
| **API** | La «ventanilla» por donde un programa le pide datos a otro (acá, a Mercado Libre) |
| **Token / credenciales** | El «carnet» con el que el bot se identifica ante Telegram o Mercado Libre |
| **Alerta** | Búsqueda guardada que el bot repite todos los días |
