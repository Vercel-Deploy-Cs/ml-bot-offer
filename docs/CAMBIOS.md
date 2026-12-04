# Cambios

## v2.0.0 (diciembre 2026)

Se rehízo el bot sobre la base de la v1.0.0 de julio de 2023, manteniendo los comandos y la idea original.

### Problemas de la v1 que se corrigieron

| Problema en 2023 | Qué pasaba | Ahora |
|---|---|---|
| Última búsqueda **compartida entre todos los usuarios** (`last_offer_params` global) | Si dos personas usaban el bot a la vez, una podía crear la alerta con la búsqueda de la otra | Cada chat tiene la suya |
| Error de búsqueda sin capturar en `/ml` | Si Mercado Libre fallaba, el bot no contestaba nada | Mensaje claro con el motivo |
| `throw NoContentError(...)` y `throw CountryError(...)` sin `new` | Los errores rompían de otra forma | Errores con código (`sin_token`, `bloqueado`, `limite`, `red`…) |
| `case 'méxico' \|\| 'mexico'` | «mexico» sin tilde no andaba | Países con o sin tildes, alias cortos (`uy`, `mx`) o código (`MLU`) |
| Separar por `-` | Un producto con guion («WH-1000XM5») rompía la búsqueda | Separador `\|`. El formato de guiones de 2023 sigue andando |
| Email `unique` en Mongo | Una sola alerta por mail | Varias alertas por persona (hasta 10), sin duplicados |
| Títulos con `<` o `&` en modo HTML | Telegram rechazaba el mensaje | Se escapan |
| 10 mensajes sueltos por búsqueda | Spam en el chat | Un solo mensaje ordenado |
| El aviso diario de las 9:00 no estaba hecho | Las alertas se guardaban y nunca se mandaban | Aviso diario por Telegram y mail, a prueba de reinicios |
| Sin forma de borrar alertas | – | `/alertas` y `/borrar N` |
| Búsqueda sin token | Desde 2025 da 403 | Token por credenciales de app, renovado solo, más modo demo |

### Mejoras nuevas

- **Ofertas ordenadas por descuento real** (precio vs. precio anterior), con % y envío gratis.
- **Búsqueda escalonada**: ofertas del día → con descuento → más baratas (avisando).
- **Precios como habla la gente**: `500k`, `500 mil`, `1,5m`, `2 palos`, rangos `300k-800k`, `hasta 500k`, `desde 1m`.
- **Precio y país en cualquier orden**, y país opcional (usa `ML_SITIO`).
- **Texto suelto = búsqueda**: escribir «notebook» sin `/ml` también busca.
- **Botón «🔔 Avisarme todos los días»** debajo de cada resultado.
- **🆕 en el aviso diario** para lo que no estaba el día anterior.
- **Menú de comandos** de Telegram registrado solo al arrancar.
- **Funciona en grupos** (`/ml@ML_offers_Bot ...`).
- **18 países** de Mercado Libre.
- **Alertas sin base de datos**: archivo JSON local si no hay `MONGO_URI`.
- **Mail opcional** con Gmail u otro SMTP.
- **`pnpm buscar`** para probar en la terminal y **`pnpm diagnostico`** para revisar la configuración.
- **Pruebas automáticas** (`pnpm test`).
- **Menos dependencias**: se sacaron `axios`, `node-telegram-bot-api` y `dotenv` (Node ya trae `fetch` y lectura de `.env`). Quedan `mongoose` (solo si hay Mongo) y `nodemailer` (solo si hay mail).
- Se borró `data_ml.js` (volcado de filtros de ejemplo que no se usaba) y `management/crud.js` (vacío).

## Pendientes e ideas

**Para que quede 100 % funcional**
- [ ] **Pedir acceso de búsqueda a OpenPlatform de Mercado Libre.** Al 04/12/2026 la cuenta no puede crear apps («Contactá al equipo de OpenPlatform») y un token válido de otra app recibe `403 PA_UNAUTHORIZED_RESULT_FROM_POLICIES` ([MERCADOLIBRE.md](MERCADOLIBRE.md)).
- [ ] Si la búsqueda pide token de usuario: renovarlo solo con `refresh_token`, guardando el nuevo en cada uso (Mercado Libre lo rota).
- [ ] Elegir dónde correrlo (proceso siempre prendido) y si las alertas van a archivo o a Mongo.

**Ideas**
- [ ] **Links de afiliado** de Mercado Libre: cada compra desde el bot deja comisión.
- [ ] **Seguir una publicación puntual**: «avisame si este link baja de $X».
- [ ] **Canal público de ofertas**: publicar las mejores del día en un canal de Telegram.
- [ ] Historial de precios por publicación, para mostrar «precio más bajo en 30 días» y detectar descuentos inflados.
- [ ] Filtros extra: solo envío gratis, solo tiendas oficiales, cuotas sin interés.
- [ ] Canal de WhatsApp reusando `manejador.js`.
