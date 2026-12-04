# 🛒 Bot de Ofertas de Mercado Libre

Bot de Telegram que **busca ofertas en Mercado Libre** y, si querés, **te avisa todos los días** a las 9 con las mejores ofertas de lo que buscaste (por Telegram y por mail).

> **En una frase:** le escribís «notebook hasta 800 mil» y te devuelve las publicaciones con más descuento, con precio, precio anterior y link.

```
Vos:  /ml notebook lenovo | 300k-800k
Bot:  🔥 Ofertas para «notebook lenovo» en Argentina, entre $ 300.000 y $ 800.000
      1. Notebook Lenovo IdeaPad 3 15" Ryzen 5 8GB 512GB SSD
         $ 689.999 (antes $ 899.999) · −23% · envío gratis
      …
      [🔔 Avisarme todos los días]
```

## Estado (diciembre 2026)

| Parte | Estado |
|---|---|
| Bot de Telegram (comandos, botones, menú) | ✅ Funciona |
| Alertas diarias (guardar, listar, borrar, aviso 9:00) | ✅ Funciona (archivo local o MongoDB) |
| Mail de las alertas | ✅ Funciona si se configura SMTP |
| **Modo demo** (datos de ejemplo, sin credenciales) | ✅ Funciona: sirve para mostrarlo y probarlo |
| **Datos reales de Mercado Libre** | ⛔ Bloqueado por Mercado Libre: la búsqueda solo se habilita a apps aprobadas por OpenPlatform (`403 PA_UNAUTHORIZED_RESULT_FROM_POLICIES`, probado el 04/12/2026). Detalle y caminos en [docs/MERCADOLIBRE.md](docs/MERCADOLIBRE.md) |

## Arrancar en 3 pasos

Necesitás Node 20.12 o más nuevo y [pnpm](https://pnpm.io).

```bash
pnpm install
cp .env.example .env        # y poné el BOT_TOKEN que te da @BotFather
pnpm start
```

Sin credenciales de Mercado Libre arranca en **modo demo**. Para datos reales, completá `ML_CLIENT_ID` y `ML_CLIENT_SECRET` en el `.env` ([cómo conseguirlos](docs/MERCADOLIBRE.md)).

## Comandos útiles

| Comando | Para qué |
|---|---|
| `pnpm start` | Prende el bot |
| `pnpm dev` | Prende el bot y lo reinicia solo al cambiar código |
| `pnpm buscar "notebook \| 300k-800k"` | Prueba una búsqueda en la terminal, sin Telegram |
| `pnpm diagnostico` | Revisa que Telegram, Mercado Libre, alertas y mail estén bien configurados |
| `pnpm test` | Corre las pruebas automáticas |

## Qué entiende el bot

| Escribís | Hace |
|---|---|
| `/ml notebook` o solo `notebook` | Busca ofertas de notebook en el país por defecto |
| `/ml notebook \| 300k-800k` | …entre $300.000 y $800.000 |
| `/ml iphone \| hasta 1,5m \| uruguay` | …hasta 1,5 millones, en Uruguay |
| `/ml iphone - 5000 - Argentina` | Formato de 2023, sigue andando |
| `/alerta` | Te avisa todos los días con tu última búsqueda |
| `/alerta tu@mail.com` | Lo mismo, y además por mail |
| `/alertas` · `/borrar 2` | Ver tus alertas · borrar la número 2 |
| `/paises` · `/ayuda` · `/dev` | Países · ayuda · autor |

## Documentación

- 📖 [Cómo funciona](docs/COMO-FUNCIONA.md): explicado para cualquier persona, sin términos técnicos.
- 🔌 [Integración y puesta en marcha](docs/INTEGRACION.md): configuración, deploy, estructura del código y cómo extenderlo.
- 🔑 [Credenciales de Mercado Libre](docs/MERCADOLIBRE.md): cómo sacarlas y qué hacer si da 403.
- 📝 [Cambios](docs/CAMBIOS.md): qué se cambió desde 2023 y qué falta.

---

Desarrollado por Carlos Joel Saldaña · [github.com/CarlosSalda](https://github.com/CarlosSalda)
