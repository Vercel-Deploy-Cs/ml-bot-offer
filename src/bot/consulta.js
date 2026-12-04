// Interpreta lo que escribe la persona: "producto | precio | país".
const { buscarSitio, sitioPorId } = require('../ml/sitios');
const { parseRango } = require('../ml/precios');

// Separa el texto en partes. Acepta tres estilos:
//   notebook lenovo | 300k-800k | argentina      (nuevo, recomendado)
//   notebook lenovo - 300000 - argentina         (el de 2023)
//   notebook lenovo                              (solo el producto)
function separarPartes(texto) {
  const t = String(texto ?? '').trim();
  if (t.includes('|')) return t.split('|');
  if (/\s-\s/.test(t)) return t.split(/\s+-\s+/);
  // Estilo 2023 sin espacios: "iphone-5000-argentina"
  const m = t.match(/^(.+?)-([\d.,]+\s*[a-z]*)-([\p{L} ]+)$/iu);
  if (m) return [m[1], m[2], m[3]];
  return [t];
}

// Devuelve { ok: true, consulta } o { ok: false, error }.
// consulta = { producto, min, max, sitio }
function interpretarConsulta(texto, sitioPorDefecto = 'MLA') {
  const partes = separarPartes(texto).map((p) => p.trim()).filter(Boolean);
  const producto = partes.shift();

  if (!producto) return { ok: false, error: 'falta_producto' };
  if (producto.length < 2) return { ok: false, error: 'producto_corto' };
  if (producto.length > 100) return { ok: false, error: 'producto_largo' };

  let sitio = null;
  let rango = null;
  // Precio y país pueden venir en cualquier orden.
  for (const parte of partes) {
    const s = buscarSitio(parte);
    if (s && !sitio) {
      sitio = s;
      continue;
    }
    const r = parseRango(parte);
    if (r && !rango) {
      rango = r;
      continue;
    }
    return { ok: false, error: 'parte_desconocida', parte };
  }

  return {
    ok: true,
    consulta: {
      producto,
      min: rango ? rango.min : null,
      max: rango ? rango.max : null,
      sitio: (sitio || sitioPorId(sitioPorDefecto) || sitioPorId('MLA')).id,
    },
  };
}

const EMAIL = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const esEmail = (t) => EMAIL.test(String(t ?? '').trim());

module.exports = { interpretarConsulta, separarPartes, esEmail };
