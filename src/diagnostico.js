// Chequea que todo esté bien configurado, paso por paso:
//   pnpm diagnostico
const { cargarEnv, leerConfig } = require('./config');
const { crearProveedorApi } = require('./ml/api');
const { crearTelegram } = require('./bot/telegram');

const ok = (t) => console.log(`  ✅ ${t}`);
const mal = (t) => console.log(`  ❌ ${t}`);
const info = (t) => console.log(`  ℹ️  ${t}`);

async function main() {
  cargarEnv();
  const config = leerConfig();

  console.log('\n1. Telegram');
  if (!config.telegramToken) mal('Falta BOT_TOKEN');
  else {
    try {
      const yo = await crearTelegram(config.telegramToken).quienSoy();
      ok(`BOT_TOKEN válido: @${yo.username}`);
    } catch (e) {
      mal(`BOT_TOKEN rechazado: ${e.message}`);
    }
  }

  console.log('\n2. Mercado Libre');
  info(`Modo: ${config.ml.modo}`);
  if (config.ml.modo === 'demo') {
    info('Sin credenciales: el bot responde con datos de ejemplo. Ver docs/MERCADOLIBRE.md');
  } else {
    const api = crearProveedorApi(config.ml);
    try {
      await api.obtenerToken();
      if (config.ml.clientId && config.ml.clientSecret) ok('Credenciales de la app aceptadas: token obtenido');
      else info('Token fijo (MELI_ACCESS_TOKEN): se valida con la búsqueda de prueba');
      const r = await api.buscarOfertas({ producto: 'notebook', sitio: config.ml.sitioPorDefecto });
      ok(`Búsqueda de prueba: ${r.items.length} resultados (${r.fuente})`);
    } catch (e) {
      mal(`${e.message}${e.status ? ` [${e.status}]` : ''}`);
      if (e.detalle) info(String(e.detalle).slice(0, 300));
      if (e.codigo === 'bloqueado') info('Token inválido/vencido o la app no tiene permiso de búsqueda. Ver docs/MERCADOLIBRE.md → "Si da 403".');
    }
  }

  console.log('\n3. Alertas');
  info(config.mongoUri ? 'Se guardan en MongoDB (MONGO_URI)' : `Se guardan en ${config.archivoAlertas}`);
  info(`Aviso diario: ${config.alertas.hora} (${config.alertas.zona})`);

  console.log('\n4. Mail');
  if (config.mail.user && config.mail.pass) info(`Activado con ${config.mail.user}${config.mail.host ? ` vía ${config.mail.host}` : ' (Gmail)'}`);
  else info('Desactivado: las alertas llegan solo por Telegram');
  console.log('');
}

main();
