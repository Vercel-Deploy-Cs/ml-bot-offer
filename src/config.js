// Lee la configuración del archivo .env y de las variables de entorno.
// Todo lo que el bot necesita saber "de afuera" pasa por acá.
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..');

function cargarEnv() {
  const archivo = path.join(RAIZ, '.env');
  if (fs.existsSync(archivo)) process.loadEnvFile(archivo);
}

function entero(valor, porDefecto, min, max) {
  const n = Number.parseInt(valor, 10);
  if (Number.isNaN(n)) return porDefecto;
  return Math.min(max, Math.max(min, n));
}

function leerConfig(env = process.env) {
  const token = (env.MELI_ACCESS_TOKEN || '').trim();
  const clientId = (env.ML_CLIENT_ID || '').trim();
  const clientSecret = (env.ML_CLIENT_SECRET || '').trim();
  const tieneCredenciales = Boolean(token || (clientId && clientSecret));

  let modo = (env.ML_MODO || '').trim().toLowerCase();
  if (modo !== 'api' && modo !== 'demo') modo = tieneCredenciales ? 'api' : 'demo';

  const hora = (env.ALERTAS_HORA || '09:00').trim();

  return {
    telegramToken: (env.BOT_TOKEN || '').trim(),
    ml: {
      modo,
      token,
      clientId,
      clientSecret,
      sitioPorDefecto: (env.ML_SITIO || 'MLA').trim().toUpperCase(),
      resultados: entero(env.ML_RESULTADOS, 8, 1, 10),
    },
    mongoUri: (env.MONGO_URI || '').trim(),
    archivoAlertas: env.ALERTAS_ARCHIVO || path.join(RAIZ, 'data', 'alertas.json'),
    alertas: {
      hora: /^\d{2}:\d{2}$/.test(hora) ? hora : '09:00',
      zona: (env.ALERTAS_ZONA || 'America/Argentina/Buenos_Aires').trim(),
      maximoPorChat: 10,
    },
    mail: {
      host: (env.SMTP_HOST || '').trim(),
      port: entero(env.SMTP_PORT, 587, 1, 65535),
      // Se aceptan los nombres viejos (2023) para no romper un .env existente.
      user: (env.SMTP_USER || env.GMAIL_NODEMAILER || '').trim(),
      pass: (env.SMTP_PASS || env.PASS_NODEMAILER || '').trim(),
      from: (env.SMTP_FROM || '').trim(),
    },
  };
}

module.exports = { cargarEnv, leerConfig, RAIZ };
