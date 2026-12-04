// La "lógica" del bot: recibe un texto y devuelve qué contestar.
// No sabe nada de Telegram, así se puede probar sin conexión (ver test/).
//
// Cada respuesta es { texto, botones? }. botones = [[{ texto, accion }]]
const { interpretarConsulta, esEmail } = require('./consulta');
const f = require('./formato');
const { ahoraEnZona } = require('../alertas/programador');

function crearManejador({ proveedor, almacen, config, log = console }) {
  // Última búsqueda de cada chat (en 2023 era una sola para todos los usuarios).
  const ultimaBusqueda = new Map();

  async function buscar(chatId, texto) {
    const r = interpretarConsulta(texto, config.ml.sitioPorDefecto);
    if (!r.ok) return [{ texto: f.mensajeError(r.error, r.parte) }];

    let resultado;
    try {
      resultado = await proveedor.buscarOfertas(r.consulta);
    } catch (e) {
      log.error(`[ml] ${e.codigo || ''} ${e.status || ''} ${e.message}`, e.detalle ? String(e.detalle).slice(0, 300) : '');
      return [{ texto: f.mensajeErrorML(e) }];
    }

    ultimaBusqueda.set(String(chatId), r.consulta);
    if (!resultado.items.length) return [{ texto: f.mensajeSinResultados(r.consulta) }];
    return [
      {
        texto: f.mensajeResultados(r.consulta, resultado),
        botones: [[{ texto: '🔔 Avisarme todos los días', accion: 'alerta' }]],
      },
    ];
  }

  async function crearAlerta(chatId, argumento) {
    const email = argumento ? argumento.trim() : null;
    if (email && !esEmail(email)) {
      return [{ texto: 'Ese mail no parece válido. Ej: <code>/alerta nombre@gmail.com</code>' }];
    }
    const consulta = ultimaBusqueda.get(String(chatId));
    if (!consulta) {
      return [{ texto: 'Primero hacé una búsqueda, por ejemplo <code>/ml notebook | 300k-800k</code>, y después mandá /alerta.' }];
    }

    const existentes = await almacen.listarPorChat(chatId);
    const repetida = existentes.find(
      (a) => a.producto.toLowerCase() === consulta.producto.toLowerCase() && a.sitio === consulta.sitio && a.min === consulta.min && a.max === consulta.max,
    );
    if (repetida && (repetida.email || null) === email) {
      return [{ texto: `Ya tenías esa alerta 👍 Te aviso todos los días a las ${config.alertas.hora}.` }];
    }
    if (existentes.length >= config.alertas.maximoPorChat) {
      return [{ texto: `Llegaste al máximo de ${config.alertas.maximoPorChat} alertas. Borrá alguna con /alertas.` }];
    }

    // Hoy ya vio los resultados: el primer aviso llega mañana.
    const { dia } = ahoraEnZona(new Date(), config.alertas.zona);
    await almacen.crear({ chatId: String(chatId), email, ...consulta, ultimoDia: dia });

    const porMail = email ? ` y a <b>${f.escapar(email)}</b>` : '';
    return [
      {
        texto:
          `¡Listo! 🔔 Todos los días a las ${config.alertas.hora} te mando por acá${porMail} las ofertas de ${f.describirConsulta(consulta)}.\n\n` +
          'Ver o borrar alertas: /alertas',
      },
    ];
  }

  async function borrarAlerta(chatId, argumento) {
    const numero = Number.parseInt(argumento, 10);
    const alertas = await almacen.listarPorChat(chatId);
    if (!alertas.length) return [{ texto: 'No tenés alertas para borrar.' }];
    if (!numero || numero < 1 || numero > alertas.length) {
      return [{ texto: `Decime el número de la alerta (1 a ${alertas.length}). Ej: <code>/borrar 1</code>\n\n${f.listaAlertas(alertas)}` }];
    }
    const alerta = alertas[numero - 1];
    await almacen.borrar(alerta.id);
    return [{ texto: `Borré la alerta de ${f.describirConsulta(alerta)} ✅` }];
  }

  // Punto de entrada: texto del mensaje → lista de respuestas.
  async function manejar(texto, { chatId, nombre } = {}) {
    const t = String(texto ?? '').trim();
    if (!t) return [];

    // "/ml@ML_offers_Bot notebook" → comando "ml", argumento "notebook"
    const m = t.match(/^\/([a-zA-Z_]+)(?:@\w+)?\s*([\s\S]*)$/);
    if (!m) return buscar(chatId, t); // Texto suelto = búsqueda.

    const comando = m[1].toLowerCase();
    const argumento = m[2].trim();

    switch (comando) {
      case 'start':
        return [{ texto: f.mensajeInicio(nombre) }];
      case 'ayuda':
      case 'help':
      case 'info':
        return [{ texto: f.AYUDA }];
      case 'ml':
      case 'buscar':
        return argumento ? buscar(chatId, argumento) : [{ texto: f.mensajeError('falta_producto') }];
      case 'alerta':
      case 'alert':
        return crearAlerta(chatId, argumento);
      case 'alertas':
        return [{ texto: f.listaAlertas(await almacen.listarPorChat(chatId)) }];
      case 'borrar':
        return borrarAlerta(chatId, argumento);
      case 'paises':
        return [{ texto: f.mensajePaises() }];
      case 'dev':
        return [{ texto: f.DEV }];
      default:
        return [{ texto: `No conozco el comando /${f.escapar(comando)}.\n\n${f.AYUDA}` }];
    }
  }

  // Botones: por ahora solo "Avisarme todos los días".
  async function manejarBoton(accion, ctx) {
    if (accion === 'alerta') return manejar('/alerta', ctx);
    return [];
  }

  return { manejar, manejarBoton, ultimaBusqueda };
}

// Lo que hace el aviso diario con cada alerta. Devuelve los cambios a guardar.
function crearRevisorDeAlertas({ proveedor, enviarTelegram, mailer, log = console }) {
  return async function revisarAlerta(alerta) {
    const resultado = await proveedor.buscarOfertas(alerta);
    if (!resultado.items.length) return {};

    const anteriores = new Set(alerta.ultimosIds || []);
    const nuevos = new Set(resultado.items.filter((it) => !anteriores.has(it.id)).map((it) => it.id));

    await enviarTelegram(alerta.chatId, f.mensajeResultados(alerta, resultado, { titulo: '☀️ Tus ofertas de hoy para', nuevos }));
    if (alerta.email && mailer) {
      try {
        await mailer.enviarAlerta(alerta.email, alerta, resultado);
      } catch (e) {
        log.error(`[mail] no se pudo mandar a ${alerta.email}:`, e.message);
      }
    }
    return { ultimosIds: resultado.items.map((it) => it.id) };
  };
}

module.exports = { crearManejador, crearRevisorDeAlertas };
