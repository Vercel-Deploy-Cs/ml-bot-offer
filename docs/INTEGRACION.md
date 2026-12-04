# Integración y puesta en marcha

Guía técnica para instalar, configurar, desplegar y extender el bot.

## Requisitos

- **Node.js 20.12 o más nuevo** (usa `fetch` nativo y `process.loadEnvFile`).
- **pnpm** (`corepack enable` lo deja listo).
- Un **bot de Telegram** creado con [@BotFather](https://t.me/BotFather): `/newbot` → te da el `BOT_TOKEN`.
- Opcional: **credenciales de Mercado Libre** ([MERCADOLIBRE.md](MERCADOLIBRE.md)). Sin ellas, modo demo.
- Opcional: **MongoDB** para las alertas. Sin Mongo se usa `data/alertas.json`.
- Opcional: **SMTP** para mandar las alertas por mail.

## Instalación local

```bash
git clone https://github.com/Vercel-Deploy-Cs/ml-bot-offer.git
cd ml-bot-offer
pnpm install
cp .env.example .env     # completar BOT_TOKEN como mínimo
pnpm diagnostico         # revisa cada pieza y dice qué falta
pnpm start
```

Al arrancar muestra un resumen:

```
Bot: @ML_offers_Bot
Mercado Libre: modo demo (datos de ejemplo, sin credenciales)
Alertas: /ruta/data/alertas.json · aviso diario 09:00 (America/Argentina/Buenos_Aires)
Mail: desactivado (faltan SMTP_USER/SMTP_PASS)
Bot escuchando mensajes de Telegram…
```

## Variables de entorno

Todas están explicadas en [`.env.example`](../.env.example).

| Variable | Obligatoria | Por defecto | Para qué |
|---|---|---|---|
| `BOT_TOKEN` | **Sí** | – | Token de Telegram (@BotFather) |
| `ML_CLIENT_ID` / `ML_CLIENT_SECRET` | No | – | App de Mercado Libre. El bot pide y renueva el token solo |
| `MELI_ACCESS_TOKEN` | No | – | Token fijo de Mercado Libre (vence a las 6 h; para pruebas) |
| `ML_MODO` | No | automático | `api` o `demo`. Vacío = `api` si hay credenciales, si no `demo` |
| `ML_SITIO` | No | `MLA` | País por defecto (`MLA` Argentina, `MLU` Uruguay, `MLM` México…) |
| `ML_RESULTADOS` | No | `8` | Ofertas por búsqueda (1 a 10) |
| `ALERTAS_HORA` | No | `09:00` | Hora del aviso diario (formato HH:MM) |
| `ALERTAS_ZONA` | No | `America/Argentina/Buenos_Aires` | Zona horaria del aviso |
| `ALERTAS_ARCHIVO` | No | `data/alertas.json` | Archivo de alertas si no hay Mongo |
| `MONGO_URI` | No | – | Si está, las alertas van a MongoDB (colección `alertas`) |
| `SMTP_USER` / `SMTP_PASS` | No | – | Activa el mail. Con Gmail: «contraseña de aplicación» |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_FROM` | No | Gmail / 587 / `SMTP_USER` | Para un proveedor que no sea Gmail (Brevo, etc.) |

Los nombres de 2023 (`GMAIL_NODEMAILER`, `PASS_NODEMAILER`, `MELI_ACCESS_TOKEN`) siguen funcionando.

## Despliegue

El bot usa **long polling**: le pregunta a Telegram cada 30 s si hay mensajes. Por eso:

- Necesita un **proceso que quede prendido** (servidor, VPS, contenedor). **No sirve** un hosting serverless tipo Vercel/Netlify Functions.
- No necesita abrir puertos ni tener dominio.
- **Una sola copia a la vez.** Si corren dos con el mismo `BOT_TOKEN`, Telegram responde 409 y el bot lo avisa al cortarse.
- Si las alertas van a archivo, la carpeta `data/` tiene que **persistir** entre reinicios (volumen). Con `MONGO_URI` no hace falta.

Ejemplo con systemd:

```ini
# /etc/systemd/system/ml-bot.service
[Unit]
Description=Bot de Ofertas de Mercado Libre
After=network-online.target

[Service]
WorkingDirectory=/opt/ml-bot-offer
ExecStart=/usr/bin/node src/index.js
Restart=always
User=mlbot

[Install]
WantedBy=multi-user.target
```

Con Docker alcanza una imagen `node:22-alpine` que haga `corepack enable && pnpm install --prod` y arranque con `node src/index.js`, montando `data/` como volumen.

## Estructura del código

```
src/
├── index.js              Arranque: conecta todas las piezas y queda escuchando
├── config.js             Lee .env y arma la configuración
├── cli.js                `pnpm buscar`: probar búsquedas sin Telegram
├── diagnostico.js        `pnpm diagnostico`: chequeo paso a paso
├── mail.js               Mail de las alertas (nodemailer, opcional)
├── bot/
│   ├── telegram.js       Conexión con Telegram (API HTTP directa, sin librerías)
│   ├── manejador.js      Lógica: texto que llega → respuestas. No conoce Telegram
│   ├── consulta.js       Entiende "producto | precio | país"
│   └── formato.js        Todos los textos que manda el bot
├── ml/
│   ├── index.js          Elige el proveedor según ML_MODO
│   ├── api.js            Proveedor real: API de Mercado Libre + token
│   ├── demo.js           Proveedor demo: datos de ejemplo
│   ├── sitios.js         Países, códigos de sitio y monedas
│   └── precios.js        "500k" → 500000 y formato de precios
└── alertas/
    ├── almacen.js        Guardar alertas (archivo JSON o MongoDB)
    └── programador.js    Aviso diario a la hora configurada
test/                     Pruebas (node:test), sin red ni Telegram reales
```

### Recorrido de un mensaje

```mermaid
sequenceDiagram
    participant U as Usuario
    participant T as telegram.js
    participant M as manejador.js
    participant C as consulta.js
    participant P as ml/api.js (o demo.js)
    U->>T: "/ml notebook | 300k-800k"
    T->>M: manejar(texto, {chatId})
    M->>C: interpretarConsulta()
    C-->>M: {producto, min, max, sitio}
    M->>P: buscarOfertas(consulta)
    P-->>M: {fuente, items[]}
    M-->>T: [{texto HTML, botones}]
    T->>U: sendMessage
```

### Piezas intercambiables

El código está separado para cambiar una parte sin tocar las demás.

**Proveedor de ofertas** (`src/ml/`). Cualquier objeto con este método:

```js
async buscarOfertas({ producto, min, max, sitio }) // → { fuente, total, items, demo? }
// item: { id, titulo, precio, precioOriginal, descuento, moneda, link, envioGratis }
```

Para sumar otra fuente (otra API, un feed de afiliados, etc.), creá `src/ml/otra.js` con esa forma y elegila en `src/ml/index.js`.

**Almacén de alertas** (`src/alertas/almacen.js`): `crear`, `listarPorChat`, `listarTodas`, `borrar`, `actualizar`. Hay dos versiones, archivo y Mongo; se puede sumar Postgres/SQLite con las mismas funciones.

**Canal de mensajería** (`src/bot/telegram.js`): `manejador.js` recibe texto y devuelve `[{ texto, botones }]`, así que otro canal (WhatsApp, web) solo necesita su propio adaptador. Lo único propio de Telegram es el HTML de `formato.js`.

### Uso como librería

```js
const { crearProveedorApi } = require('./src/ml/api');
const ml = crearProveedorApi({ clientId: '...', clientSecret: '...' });
const { items } = await ml.buscarOfertas({ producto: 'notebook', max: 800000, sitio: 'MLA' });
```

## Alertas diarias: detalles

- Cada minuto el programador mira la hora en `ALERTAS_ZONA`. Desde `ALERTAS_HORA` en adelante, procesa las alertas que todavía no se mandaron **ese día** (campo `ultimoDia`).
- Si el bot estuvo apagado a las 9, al prender manda las que faltaban del día. Nunca manda dos veces el mismo día.
- Al crear una alerta se marca como «ya enviada hoy», porque la persona acaba de ver los resultados.
- Se guardan los IDs enviados (`ultimosIds`) para marcar con 🆕 lo que aparece nuevo.
- Si Mercado Libre rechaza las credenciales, corta la vuelta y reintenta al minuto siguiente.
- Máximo 10 alertas por chat. Si ya existe una igual, no se duplica.

Formato en `data/alertas.json` (igual en Mongo, con `_id`):

```json
{
  "id": "a1b2c3d4e5",
  "chatId": "123456789",
  "email": "ana@mail.com",
  "producto": "notebook",
  "min": 300000,
  "max": 800000,
  "sitio": "MLA",
  "creada": "2026-12-04T15:20:00.000Z",
  "ultimoDia": "2026-12-04",
  "ultimosIds": ["MLA123", "MLA456"]
}
```

## Pruebas

```bash
pnpm test
```

Cubren la lectura de precios y países, los comandos del bot de punta a punta en modo demo, las alertas (crear, duplicadas, borrar, aviso de las 9 y marcado de nuevas), la API de Mercado Libre con respuestas simuladas (token, filtros, 403) y el adaptador de Telegram con un servidor simulado. No usan red.

## Problemas comunes

| Síntoma | Causa | Solución |
|---|---|---|
| `BOT_TOKEN inválido` | Token mal copiado o revocado | Pedirlo de nuevo en @BotFather (`/token`) |
| `Hay otra copia del bot corriendo (409)` | Dos procesos con el mismo token | Dejar uno solo |
| El bot contesta «Modo demo» | No hay credenciales de Mercado Libre | Ver [MERCADOLIBRE.md](MERCADOLIBRE.md) |
| `No pude consultar Mercado Libre … 403` | Token vencido/inválido o app sin permiso | `pnpm diagnostico` y [MERCADOLIBRE.md](MERCADOLIBRE.md#si-da-403) |
| No llegan mails | Gmail pide «contraseña de aplicación» | Generarla en la cuenta de Google y ponerla en `SMTP_PASS` |
| Alertas que se pierden al reiniciar | `data/` no persiste | Montar volumen o usar `MONGO_URI` |
