// Arma los textos que manda el bot (formato HTML de Telegram).
const { formatearPrecio, describirRango } = require('../ml/precios');
const { sitioPorId, SITIOS } = require('../ml/sitios');

// Telegram en modo HTML se rompe con <, > o & sueltos en un título.
function escapar(texto) {
  return String(texto ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function recortar(texto, largo = 90) {
  const t = String(texto ?? '');
  return t.length > largo ? `${t.slice(0, largo - 1).trimEnd()}…` : t;
}

const FUENTES = {
  oferta_del_dia: 'Ofertas del día, ordenadas por mayor descuento',
  con_descuento: 'Publicaciones con descuento, ordenadas por mayor descuento',
  sin_descuento: 'No encontré descuentos: te muestro las más baratas',
};

function describirConsulta(consulta) {
  const sitio = sitioPorId(consulta.sitio);
  return `«${escapar(consulta.producto)}» en ${sitio ? sitio.pais : consulta.sitio}, ${describirRango(consulta, sitio?.moneda)}`;
}

function lineaItem(item, i, { nuevos } = {}) {
  const marca = nuevos && nuevos.has(item.id) ? '🆕 ' : '';
  let precio = `<b>${formatearPrecio(item.precio, item.moneda)}</b>`;
  if (item.precioOriginal) precio += ` <s>${formatearPrecio(item.precioOriginal, item.moneda)}</s> · −${item.descuento}%`;
  if (item.envioGratis) precio += ' · envío gratis';
  return `${i + 1}. ${marca}<a href="${escapar(item.link)}">${escapar(recortar(item.titulo))}</a>\n    ${precio}`;
}

function mensajeResultados(consulta, resultado, { titulo = '🔥 Ofertas para', nuevos } = {}) {
  const lineas = [`${titulo} ${describirConsulta(consulta)}`];
  if (resultado.demo) lineas.push('<i>Modo demo: precios de ejemplo, no son reales.</i>');
  if (FUENTES[resultado.fuente]) lineas.push(`<i>${FUENTES[resultado.fuente]}.</i>`);
  lineas.push('');
  resultado.items.forEach((item, i) => lineas.push(lineaItem(item, i, { nuevos })));
  return lineas.join('\n');
}

function mensajeSinResultados(consulta) {
  return (
    `No encontré nada para ${describirConsulta(consulta)} 😕\n\n` +
    'Probá con menos palabras o sin rango de precio. Ej: <code>/ml notebook</code>'
  );
}

const AYUDA =
  '<b>Bot de Ofertas de Mercado Libre</b> 🛒\n\n' +
  'Buscá ofertas escribiendo el producto. Podés sumar precio y país separados por <code>|</code>:\n\n' +
  '<code>/ml notebook</code>\n' +
  '<code>/ml notebook lenovo | 300k-800k</code>\n' +
  '<code>/ml iphone 15 | hasta 1,5m | argentina</code>\n' +
  '<code>/ml zapatillas nike | 50000 | uruguay</code>\n\n' +
  'También podés escribir el producto directo, sin <code>/ml</code>.\n\n' +
  '<b>Precio:</b> <code>300000</code> (desde), <code>300k-800k</code> (entre), <code>hasta 500k</code>.\n' +
  'Entiende <code>k</code>/<code>mil</code> y <code>m</code>/<code>palo</code>.\n\n' +
  '<b>Alertas diarias</b> 🔔\n' +
  '/alerta – te aviso todos los días con la última búsqueda\n' +
  '/alerta tu@mail.com – además te llega por mail\n' +
  '/alertas – ver tus alertas\n' +
  '/borrar 2 – borrar la alerta número 2\n\n' +
  '/paises – países disponibles\n' +
  '/dev – quién lo hizo';

function mensajeInicio(nombre) {
  const hola = nombre ? `¡Hola, ${escapar(nombre)}! 👋` : '¡Hola! 👋';
  return `${hola}\n\n${AYUDA}`;
}

function mensajePaises() {
  return '<b>Países disponibles</b>\n\n' + SITIOS.map((s) => `${s.pais} – <code>${s.alias[s.alias.length - 1]}</code>`).join('\n');
}

const DEV = '¡Hola! 👋\n\nDesarrollado por Carlos Joel Saldaña\nGitHub: github.com/CarlosSalda';

function mensajeError(error, parte) {
  switch (error) {
    case 'falta_producto':
      return 'Decime qué producto buscar. Ej: <code>/ml notebook | 300k-800k</code>';
    case 'producto_corto':
      return 'El producto es muy corto. Escribí al menos 2 letras.';
    case 'producto_largo':
      return 'El producto es muy largo. Probá con menos palabras.';
    case 'parte_desconocida':
      return (
        `No entendí «${escapar(parte)}». Después del producto va el precio o el país.\n\n` +
        'Ej: <code>/ml notebook | 300k-800k | argentina</code>\nPaíses: /paises'
      );
    default:
      return 'Algo salió mal. Probá de nuevo.';
  }
}

// Mensaje para errores al consultar Mercado Libre.
function mensajeErrorML(e) {
  const motivos = {
    sin_token: 'el bot no tiene credenciales de Mercado Libre configuradas',
    token: 'Mercado Libre rechazó las credenciales del bot',
    bloqueado: 'Mercado Libre rechazó la búsqueda (403: token vencido o app sin permiso)',
    limite: 'Mercado Libre pidió esperar un momento',
    red: 'no hubo conexión con Mercado Libre',
  };
  const motivo = motivos[e && e.codigo] || 'Mercado Libre respondió con un error';
  return `No pude consultar Mercado Libre: ${motivo}. 😕\nProbá de nuevo en un rato.`;
}

function listaAlertas(alertas) {
  if (!alertas.length) {
    return 'No tenés alertas. Hacé una búsqueda con /ml y después mandá /alerta.';
  }
  const lineas = alertas.map((a, i) => {
    const mail = a.email ? ` · ✉️ ${escapar(a.email)}` : '';
    return `${i + 1}. ${describirConsulta(a)}${mail}`;
  });
  return `<b>Tus alertas</b> 🔔\n\n${lineas.join('\n')}\n\nPara borrar una: <code>/borrar 1</code>`;
}

module.exports = {
  escapar,
  recortar,
  describirConsulta,
  mensajeResultados,
  mensajeSinResultados,
  mensajeInicio,
  mensajePaises,
  mensajeError,
  mensajeErrorML,
  listaAlertas,
  AYUDA,
  DEV,
};
