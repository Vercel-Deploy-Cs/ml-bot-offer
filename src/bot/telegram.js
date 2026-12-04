// Conexión con Telegram usando su API HTTP directamente (sin librerías).
// Usa "long polling": el bot le pregunta a Telegram cada tanto si hay mensajes nuevos.
// Docs: https://core.telegram.org/bots/api

const COMANDOS = [
  { command: 'ml', description: 'Buscar ofertas: /ml producto | precio | país' },
  { command: 'alerta', description: 'Aviso diario de tu última búsqueda (opcional: mail)' },
  { command: 'alertas', description: 'Ver tus alertas' },
  { command: 'borrar', description: 'Borrar una alerta: /borrar 1' },
  { command: 'paises', description: 'Países disponibles' },
  { command: 'ayuda', description: 'Cómo se usa' },
];

function crearTelegram(token, { fetch = globalThis.fetch, log = console } = {}) {
  const base = `https://api.telegram.org/bot${token}`;

  async function llamar(metodo, datos = {}, timeoutMs = 20_000) {
    const r = await fetch(`${base}/${metodo}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(datos),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const j = await r.json().catch(() => ({}));
    if (!j.ok) {
      const e = new Error(`Telegram ${metodo}: ${j.description || r.status}`);
      e.status = j.error_code || r.status;
      e.reintentarEn = j.parameters && j.parameters.retry_after;
      throw e;
    }
    return j.result;
  }

  function teclado(botones) {
    if (!botones) return undefined;
    return { inline_keyboard: botones.map((fila) => fila.map((b) => ({ text: b.texto, callback_data: b.accion }))) };
  }

  async function enviar(chatId, texto, botones) {
    return llamar('sendMessage', {
      chat_id: chatId,
      text: texto,
      parse_mode: 'HTML',
      link_preview_options: { is_disabled: true },
      reply_markup: teclado(botones),
    });
  }

  // Escucha mensajes para siempre. Cada mensaje se atiende en paralelo,
  // así una búsqueda lenta no frena a los demás usuarios.
  async function atender(u, { alMensaje, alBoton }) {
    if (u.message && u.message.text) {
      const m = u.message;
      await alMensaje(m.text, { chatId: m.chat.id, nombre: m.from && m.from.first_name });
    } else if (u.callback_query) {
      const q = u.callback_query;
      await llamar('answerCallbackQuery', { callback_query_id: q.id }).catch(() => {});
      if (q.message) await alBoton(q.data, { chatId: q.message.chat.id, nombre: q.from && q.from.first_name });
    }
  }

  async function escuchar(manejadores) {
    let offset = 0;
    log.log('Bot escuchando mensajes de Telegram…');

    for (;;) {
      let updates = [];
      try {
        updates = await llamar('getUpdates', { offset, timeout: 30, allowed_updates: ['message', 'callback_query'] }, 40_000);
      } catch (e) {
        if (e.status === 401) throw new Error('BOT_TOKEN inválido: Telegram lo rechazó (401).');
        if (e.status === 409) throw new Error('Hay otra copia del bot corriendo con el mismo BOT_TOKEN (409).');
        log.error('[telegram]', e.message);
        await new Promise((r) => setTimeout(r, (e.reintentarEn || 5) * 1000));
        continue;
      }

      for (const u of updates) {
        offset = u.update_id + 1;
        atender(u, manejadores).catch((e) => log.error('[bot] error con un mensaje:', e.message));
      }
    }
  }

  return {
    llamar,
    enviar,
    escuchar,
    quienSoy: () => llamar('getMe'),
    registrarComandos: () => llamar('setMyCommands', { commands: COMANDOS }),
  };
}

module.exports = { crearTelegram, COMANDOS };
