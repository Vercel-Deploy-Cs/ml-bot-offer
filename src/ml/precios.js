// Entender precios escritos "a mano" y mostrarlos lindos.
const { normalizar } = require('./sitios');

const MILES = /(k|mil|lucas?)$/;
const MILLONES = /(m|millon|millones|palos?)$/;

// "5000", "5.000", "500k", "500 mil", "1,5m", "$ 2.300.000" → número entero.
// Devuelve null si no es un precio.
function parsePrecio(texto) {
  let t = normalizar(texto).replace(/\s+/g, '').replace(/^\$/, '');
  if (!t) return null;

  let multiplicador = 1;
  if (MILLONES.test(t)) {
    multiplicador = 1_000_000;
    t = t.replace(MILLONES, '');
  } else if (MILES.test(t)) {
    multiplicador = 1_000;
    t = t.replace(MILES, '');
  }

  if (t.includes(',')) {
    // Formato argentino: punto = miles, coma = decimales.
    t = t.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(t)) {
    // "5.000" o "2.300.000": los puntos son de miles.
    t = t.replace(/\./g, '');
  }

  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  return Math.round(Number(t) * multiplicador);
}

// Rango de precios:
//   "300000"         → desde 300.000 (como en la versión 2023: precio mínimo)
//   "300k-800k"      → entre 300.000 y 800.000
//   "300k a 800k"    → igual
//   "hasta 500k"     → hasta 500.000
//   "-500k"          → hasta 500.000
//   "desde 300k"     → desde 300.000
// Devuelve { min, max } (cualquiera puede ser null) o null si no se entiende.
function parseRango(texto) {
  const t = normalizar(texto);
  if (!t) return null;

  let m = t.match(/^(hasta|max|maximo|menos de)\s*(.+)$/);
  if (m) {
    const max = parsePrecio(m[2]);
    return max == null ? null : { min: null, max };
  }
  m = t.match(/^(desde|min|minimo|mas de)\s*(.+)$/);
  if (m) {
    const min = parsePrecio(m[2]);
    return min == null ? null : { min, max: null };
  }
  if (t.startsWith('-')) {
    const max = parsePrecio(t.slice(1));
    return max == null ? null : { min: null, max };
  }

  m = t.match(/^(.+?)\s*(?:-|\ba\b)\s*(.+)$/);
  if (m) {
    const min = parsePrecio(m[1]);
    const max = parsePrecio(m[2]);
    if (min != null && max != null) return min <= max ? { min, max } : { min: max, max: min };
  }

  const min = parsePrecio(t);
  return min == null ? null : { min, max: null };
}

function formatearPrecio(monto, moneda = 'ARS') {
  if (monto == null || Number.isNaN(Number(monto))) return '';
  try {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: moneda,
      maximumFractionDigits: 0,
    }).format(monto);
  } catch {
    return `${moneda} ${Math.round(monto).toLocaleString('es-AR')}`;
  }
}

function describirRango({ min, max }, moneda) {
  if (min != null && max != null) return `entre ${formatearPrecio(min, moneda)} y ${formatearPrecio(max, moneda)}`;
  if (min != null) return `desde ${formatearPrecio(min, moneda)}`;
  if (max != null) return `hasta ${formatearPrecio(max, moneda)}`;
  return 'cualquier precio';
}

module.exports = { parsePrecio, parseRango, formatearPrecio, describirRango };
