// Arranque del bot: lee la configuración, conecta todo y se queda escuchando.
const { cargarEnv, leerConfig } = require('./config');
const { crearProveedor } = require('./ml');
const { crearAlmacen } = require('./alertas/almacen');
const { crearProgramador } = require('./alertas/programador');
const { crearMailer } = require('./mail');
const { crearTelegram } = require('./bot/telegram');
const { crearManejador, crearRevisorDeAlertas } = require('./bot/manejador');

async function main() {
  cargarEnv();
  const config = leerConfig();

  if (!config.telegramToken) {
    console.error('Falta BOT_TOKEN en el .env (te lo da @BotFather en Telegram). Ver docs/INTEGRACION.md.');
    process.exit(1);
  }

  const proveedor = crearProveedor(config.ml);
  const almacen = crearAlmacen(config);
  const mailer = crearMailer(config.mail);
  const telegram = crearTelegram(config.telegramToken);

  const yo = await telegram.quienSoy().catch((e) => {
    throw new Error(e.status === 401 ? 'BOT_TOKEN inválido: Telegram lo rechazó. Revisalo en @BotFather.' : e.message);
  });
  console.log(`Bot: @${yo.username}`);
  console.log(`Mercado Libre: modo ${config.ml.modo}${config.ml.modo === 'demo' ? ' (datos de ejemplo, sin credenciales)' : ''}`);
  console.log(`Alertas: ${almacen.nombre === 'mongo' ? 'MongoDB' : config.archivoAlertas} · aviso diario ${config.alertas.hora} (${config.alertas.zona})`);
  console.log(`Mail: ${mailer ? 'activado' : 'desactivado (faltan SMTP_USER/SMTP_PASS)'}`);
  await telegram.registrarComandos().catch((e) => console.error('[telegram] no se pudo registrar el menú:', e.message));

  const manejador = crearManejador({ proveedor, almacen, config });

  async function responder(chatId, respuestas) {
    for (const r of respuestas) await telegram.enviar(chatId, r.texto, r.botones);
  }

  const programador = crearProgramador({
    hora: config.alertas.hora,
    zona: config.alertas.zona,
    almacen,
    revisarAlerta: crearRevisorDeAlertas({ proveedor, mailer, enviarTelegram: (chatId, texto) => telegram.enviar(chatId, texto) }),
  });
  programador.iniciar();

  await telegram.escuchar({
    alMensaje: async (texto, ctx) => responder(ctx.chatId, await manejador.manejar(texto, ctx)),
    alBoton: async (accion, ctx) => responder(ctx.chatId, await manejador.manejarBoton(accion, ctx)),
  });
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
