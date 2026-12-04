// Probar una búsqueda desde la terminal, sin Telegram:
//   pnpm buscar "notebook lenovo | 300k-800k | argentina"
const { cargarEnv, leerConfig } = require('./config');
const { crearProveedor } = require('./ml');
const { crearManejador } = require('./bot/manejador');

function aTextoPlano(html) {
  return html
    .replace(/<a href="([^"]+)">([^<]+)<\/a>/g, '$2\n    $1')
    .replace(/<s>([^<]+)<\/s>/g, '(antes $1)')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

async function main() {
  cargarEnv();
  const config = leerConfig();
  const texto = process.argv.slice(2).join(' ').trim();
  if (!texto) {
    console.log('Uso: pnpm buscar "producto | precio | país"');
    process.exit(1);
  }
  const almacenVacio = { listarPorChat: async () => [] };
  const manejador = crearManejador({ proveedor: crearProveedor(config.ml), almacen: almacenVacio, config });
  console.log(`(modo ${config.ml.modo})\n`);
  for (const r of await manejador.manejar(texto, { chatId: 'cli' })) console.log(aTextoPlano(r.texto), '\n');
}

main();
