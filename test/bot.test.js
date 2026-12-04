// Prueba el bot de punta a punta sin Telegram ni Mercado Libre reales.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { leerConfig } = require('../src/config');
const { crearProveedorDemo } = require('../src/ml/demo');
const { crearProveedorApi } = require('../src/ml/api');
const { crearAlmacenArchivo } = require('../src/alertas/almacen');
const { crearProgramador, ahoraEnZona } = require('../src/alertas/programador');
const { crearManejador, crearRevisorDeAlertas } = require('../src/bot/manejador');

function armar() {
  const archivo = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mlbot-')), 'alertas.json');
  const config = leerConfig({ BOT_TOKEN: 'x' });
  const almacen = crearAlmacenArchivo(archivo);
  const proveedor = crearProveedorDemo(config.ml);
  const log = { error() {}, log() {} };
  return { config, almacen, proveedor, archivo, bot: crearManejador({ proveedor, almacen, config, log }) };
}

test('sin credenciales arranca en modo demo', () => {
  assert.equal(leerConfig({}).ml.modo, 'demo');
  assert.equal(leerConfig({ ML_CLIENT_ID: '1', ML_CLIENT_SECRET: 's' }).ml.modo, 'api');
  assert.equal(leerConfig({ MELI_ACCESS_TOKEN: 'APP_USR-1' }).ml.modo, 'api');
  // Nombres viejos del mail siguen andando.
  assert.equal(leerConfig({ GMAIL_NODEMAILER: 'a@b.com' }).mail.user, 'a@b.com');
});

test('/start y comando desconocido', async () => {
  const { bot } = armar();
  const [r] = await bot.manejar('/start', { chatId: 1, nombre: 'Ana <3' });
  assert.match(r.texto, /Hola, Ana &lt;3/);
  const [r2] = await bot.manejar('/cualquiera', { chatId: 1 });
  assert.match(r2.texto, /No conozco el comando/);
});

test('/ml devuelve ofertas ordenadas por descuento con botón de alerta', async () => {
  const { bot } = armar();
  const [r] = await bot.manejar('/ml notebook | hasta 900k', { chatId: 1 });
  assert.match(r.texto, /Ofertas para «notebook» en Argentina, hasta/);
  assert.match(r.texto, /Modo demo/);
  assert.match(r.texto, /−\d+%/);
  assert.equal(r.botones[0][0].accion, 'alerta');
  const descuentos = [...r.texto.matchAll(/−(\d+)%/g)].map((m) => Number(m[1]));
  assert.deepEqual(descuentos, [...descuentos].sort((a, b) => b - a));
});

test('texto suelto también busca, y /ml@NombreBot funciona en grupos', async () => {
  const { bot } = armar();
  assert.match((await bot.manejar('iphone', { chatId: 1 }))[0].texto, /iPhone/);
  assert.match((await bot.manejar('/ml@ML_offers_Bot iphone', { chatId: 1 }))[0].texto, /iPhone/);
});

test('sin resultados y errores de formato', async () => {
  const { bot } = armar();
  assert.match((await bot.manejar('/ml tractor', { chatId: 1 }))[0].texto, /No encontré nada/);
  assert.match((await bot.manejar('/ml iphone | 128gb', { chatId: 1 }))[0].texto, /No entendí «128gb»/);
  assert.match((await bot.manejar('/ml', { chatId: 1 }))[0].texto, /Decime qué producto/);
});

test('la última búsqueda es de cada chat (bug 2023: era compartida)', async () => {
  const { bot, almacen } = armar();
  await bot.manejar('/ml notebook', { chatId: 1 });
  await bot.manejar('/ml iphone', { chatId: 2 });
  await bot.manejar('/alerta', { chatId: 1 });
  const [a] = await almacen.listarPorChat(1);
  assert.equal(a.producto, 'notebook');
});

test('alertas: crear, repetida, mail inválido, listar, borrar', async () => {
  const { bot, almacen } = armar();
  assert.match((await bot.manejar('/alerta', { chatId: 7 }))[0].texto, /Primero hacé una búsqueda/);
  await bot.manejar('/ml zapatillas | uruguay', { chatId: 7 });
  assert.match((await bot.manejar('/alerta no-es-mail', { chatId: 7 }))[0].texto, /no parece válido/);
  assert.match((await bot.manejar('/alerta ana@mail.com', { chatId: 7 }))[0].texto, /ana@mail\.com/);
  assert.match((await bot.manejar('/alerta ana@mail.com', { chatId: 7 }))[0].texto, /Ya tenías esa alerta/);
  assert.match((await bot.manejarBoton('alerta', { chatId: 7 }))[0].texto, /Listo/); // sin mail = otra alerta
  assert.equal((await almacen.listarPorChat(7)).length, 2);
  assert.match((await bot.manejar('/alertas', { chatId: 7 }))[0].texto, /1\. «zapatillas» en Uruguay/);
  assert.match((await bot.manejar('/borrar 9', { chatId: 7 }))[0].texto, /número de la alerta \(1 a 2\)/);
  assert.match((await bot.manejar('/borrar 1', { chatId: 7 }))[0].texto, /Borré/);
  assert.equal((await almacen.listarPorChat(7)).length, 1);
});

test('aviso diario: manda a las 9 una sola vez por día y marca lo nuevo', async () => {
  const { almacen, proveedor } = armar();
  const zona = 'America/Argentina/Buenos_Aires';
  await almacen.crear({ chatId: '5', email: null, producto: 'notebook', min: null, max: null, sitio: 'MLA', ultimoDia: '2026-12-03', ultimosIds: ['DEMO1'] });

  const enviados = [];
  let ahora = new Date('2026-12-04T11:59:00Z'); // 08:59 en Argentina
  const prog = crearProgramador({
    hora: '09:00',
    zona,
    almacen,
    ahora: () => ahora,
    revisarAlerta: crearRevisorDeAlertas({ proveedor, mailer: null, enviarTelegram: async (chatId, texto) => enviados.push({ chatId, texto }) }),
  });

  await prog.tick();
  assert.equal(enviados.length, 0);
  ahora = new Date('2026-12-04T12:00:00Z'); // 09:00
  await prog.tick();
  await prog.tick();
  assert.equal(enviados.length, 1);
  assert.match(enviados[0].texto, /Tus ofertas de hoy/);
  assert.match(enviados[0].texto, /🆕/);
  const [a] = await almacen.listarTodas();
  assert.equal(a.ultimoDia, '2026-12-04');
  assert.ok(a.ultimosIds.length > 0);
  assert.deepEqual(ahoraEnZona(ahora, zona), { dia: '2026-12-04', hhmm: '09:00' });
});

test('API: arma bien la consulta, renueva token y traduce el 403', async () => {
  const llamadas = [];
  const fakeFetch = async (url, opts = {}) => {
    const u = String(url);
    llamadas.push({ u, auth: opts.headers && opts.headers.authorization });
    if (u.endsWith('/oauth/token')) return new Response(JSON.stringify({ access_token: 'TK', expires_in: 21600 }));
    const q = new URL(u).searchParams;
    if (q.get('promotion_type')) return new Response(JSON.stringify({ results: [] }));
    return new Response(
      JSON.stringify({
        paging: { total: 2 },
        results: [
          { id: 'A', title: 'Uno', price: 90, original_price: 100, currency_id: 'ARS', permalink: 'https://x/a', shipping: { free_shipping: true } },
          { id: 'B', title: 'Dos', price: 50, original_price: 100, currency_id: 'ARS', permalink: 'https://x/b' },
        ],
      }),
    );
  };
  const api = crearProveedorApi({ clientId: '1', clientSecret: 's', fetch: fakeFetch });
  const r = await api.buscarOfertas({ producto: 'tv', min: 10, max: null, sitio: 'MLA' });
  assert.equal(r.fuente, 'con_descuento');
  assert.deepEqual(r.items.map((i) => [i.id, i.descuento]), [['B', 50], ['A', 10]]);
  const busqueda = new URL(llamadas[1].u);
  assert.equal(busqueda.pathname, '/sites/MLA/search');
  assert.equal(busqueda.searchParams.get('price'), '10-*');
  assert.equal(llamadas[1].auth, 'Bearer TK');
  assert.equal(llamadas.filter((l) => l.u.endsWith('/oauth/token')).length, 1);

  const bloqueada = crearProveedorApi({ token: 'X', fetch: async () => new Response('{"message":"forbidden"}', { status: 403 }) });
  await assert.rejects(bloqueada.buscarOfertas({ producto: 'tv' }), { codigo: 'bloqueado' });
  const sinNada = crearProveedorApi({ fetch: fakeFetch });
  await assert.rejects(sinNada.buscarOfertas({ producto: 'tv' }), { codigo: 'sin_token' });
});

test('si Mercado Libre falla, el usuario recibe un mensaje claro', async () => {
  const { config, almacen } = armar();
  const proveedor = { buscarOfertas: async () => { const e = new Error('x'); e.codigo = 'bloqueado'; throw e; } };
  const bot = crearManejador({ proveedor, almacen, config, log: { error() {} } });
  assert.match((await bot.manejar('/ml tv', { chatId: 1 }))[0].texto, /No pude consultar Mercado Libre/);
});
