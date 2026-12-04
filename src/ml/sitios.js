// Países de Mercado Libre: código de sitio, moneda y cómo lo puede escribir la gente.

const SITIOS = [
  { id: 'MLA', pais: 'Argentina', moneda: 'ARS', dominio: 'mercadolibre.com.ar', alias: ['argentina', 'ar', 'arg'] },
  { id: 'MLB', pais: 'Brasil', moneda: 'BRL', dominio: 'mercadolivre.com.br', alias: ['brasil', 'brazil', 'br'] },
  { id: 'MLC', pais: 'Chile', moneda: 'CLP', dominio: 'mercadolibre.cl', alias: ['chile', 'cl'] },
  { id: 'MCO', pais: 'Colombia', moneda: 'COP', dominio: 'mercadolibre.com.co', alias: ['colombia', 'co', 'col'] },
  { id: 'MLM', pais: 'México', moneda: 'MXN', dominio: 'mercadolibre.com.mx', alias: ['mexico', 'mx', 'mex'] },
  { id: 'MLU', pais: 'Uruguay', moneda: 'UYU', dominio: 'mercadolibre.com.uy', alias: ['uruguay', 'uy', 'uru'] },
  { id: 'MPE', pais: 'Perú', moneda: 'PEN', dominio: 'mercadolibre.com.pe', alias: ['peru', 'pe'] },
  { id: 'MEC', pais: 'Ecuador', moneda: 'USD', dominio: 'mercadolibre.com.ec', alias: ['ecuador', 'ec'] },
  { id: 'MLV', pais: 'Venezuela', moneda: 'VES', dominio: 'mercadolibre.com.ve', alias: ['venezuela', 've'] },
  { id: 'MPY', pais: 'Paraguay', moneda: 'PYG', dominio: 'mercadolibre.com.py', alias: ['paraguay', 'py'] },
  { id: 'MBO', pais: 'Bolivia', moneda: 'BOB', dominio: 'mercadolibre.com.bo', alias: ['bolivia', 'bo'] },
  { id: 'MRD', pais: 'República Dominicana', moneda: 'DOP', dominio: 'mercadolibre.com.do', alias: ['republica dominicana', 'dominicana', 'rd'] },
  { id: 'MCR', pais: 'Costa Rica', moneda: 'CRC', dominio: 'mercadolibre.co.cr', alias: ['costa rica', 'cr'] },
  { id: 'MPA', pais: 'Panamá', moneda: 'USD', dominio: 'mercadolibre.com.pa', alias: ['panama', 'pa'] },
  { id: 'MGT', pais: 'Guatemala', moneda: 'GTQ', dominio: 'mercadolibre.com.gt', alias: ['guatemala', 'gt'] },
  { id: 'MHN', pais: 'Honduras', moneda: 'HNL', dominio: 'mercadolibre.com.hn', alias: ['honduras', 'hn'] },
  { id: 'MNI', pais: 'Nicaragua', moneda: 'NIO', dominio: 'mercadolibre.com.ni', alias: ['nicaragua', 'ni'] },
  { id: 'MSV', pais: 'El Salvador', moneda: 'USD', dominio: 'mercadolibre.com.sv', alias: ['el salvador', 'salvador', 'sv'] },
];

// "México" → "mexico": minúsculas, sin tildes, sin espacios de más.
function normalizar(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

// Acepta el nombre del país, un alias corto ("uy") o el código ("MLU").
function buscarSitio(texto) {
  const t = normalizar(texto);
  if (!t) return null;
  return SITIOS.find((s) => s.id.toLowerCase() === t || s.alias.includes(t)) || null;
}

function sitioPorId(id) {
  return SITIOS.find((s) => s.id === String(id).toUpperCase()) || null;
}

module.exports = { SITIOS, normalizar, buscarSitio, sitioPorId };
