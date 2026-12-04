// Simula a Telegram: llega un mensaje y un toque de botón, el bot contesta.
const test = require('node:test');
const assert = require('node:assert/strict');
const { crearTelegram } = require('../src/bot/telegram');

test('recibe mensajes y botones, y manda HTML con botones', async () => {
  const enviados = [];
  let vuelta = 0;
  const fakeFetch = async (url, opts) => {
    const metodo = String(url).split('/').pop();
    const datos = JSON.parse(opts.body);
    if (metodo === 'getUpdates') {
      vuelta += 1;
      if (vuelta === 1) {
        return Response.json({
          ok: true,
          result: [
            { update_id: 10, message: { text: '/ml tv', chat: { id: 99 }, from: { first_name: 'Ana' } } },
            { update_id: 11, callback_query: { id: 'q1', data: 'alerta', from: { first_name: 'Ana' }, message: { chat: { id: 99 } } } },
          ],
        });
      }
      assert.equal(datos.offset, 12); // no repite mensajes ya leídos
      return Response.json({ ok: false, error_code: 401, description: 'Unauthorized' }); // corta el bucle
    }
    enviados.push({ metodo, datos });
    return Response.json({ ok: true, result: {} });
  };

  const tg = crearTelegram('TOKEN', { fetch: fakeFetch, log: { log() {}, error() {} } });
  const recibidos = [];
  await assert.rejects(
    tg.escuchar({
      alMensaje: async (texto, ctx) => {
        recibidos.push(['msg', texto, ctx]);
        await tg.enviar(ctx.chatId, '<b>hola</b>', [[{ texto: 'Avisarme', accion: 'alerta' }]]);
      },
      alBoton: async (accion, ctx) => recibidos.push(['boton', accion, ctx]),
    }),
    /BOT_TOKEN inválido/,
  );
  await new Promise((r) => setImmediate(r));

  assert.deepEqual(recibidos[0], ['msg', '/ml tv', { chatId: 99, nombre: 'Ana' }]);
  assert.deepEqual(recibidos[1], ['boton', 'alerta', { chatId: 99, nombre: 'Ana' }]);
  const msj = enviados.find((e) => e.metodo === 'sendMessage');
  assert.equal(msj.datos.parse_mode, 'HTML');
  assert.deepEqual(msj.datos.reply_markup, { inline_keyboard: [[{ text: 'Avisarme', callback_data: 'alerta' }]] });
  assert.ok(enviados.some((e) => e.metodo === 'answerCallbackQuery'));
});
