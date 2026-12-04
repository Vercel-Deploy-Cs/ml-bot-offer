// Proveedor "api": consulta la API oficial de Mercado Libre.
//
// Desde 2025 Mercado Libre exige token para buscar (sin token responde 403).
// El token se consigue con las credenciales de una app propia en
// developers.mercadolibre.com.ar (ver docs/MERCADOLIBRE.md).

const BASE = 'https://api.mercadolibre.com';

class ErrorML extends Error {
  // codigo: 'sin_token' | 'token' | 'bloqueado' | 'limite' | 'red' | 'http'
  constructor(mensaje, { codigo = 'http', status = null, detalle = null } = {}) {
    super(mensaje);
    this.name = 'ErrorML';
    this.codigo = codigo;
    this.status = status;
    this.detalle = detalle;
  }
}

// Pasa una publicación de la API al formato que usa el bot.
function normalizarItem(item) {
  const precio = Number(item.price);
  const original = item.original_price != null ? Number(item.original_price) : null;
  const descuento = original && original > precio ? Math.round((1 - precio / original) * 100) : 0;
  return {
    id: item.id,
    titulo: item.title,
    precio,
    precioOriginal: descuento > 0 ? original : null,
    descuento,
    moneda: item.currency_id,
    link: item.permalink,
    envioGratis: Boolean(item.shipping && item.shipping.free_shipping),
  };
}

// Primero las de mayor descuento; a igual descuento, la más barata.
function ordenarOfertas(items) {
  return [...items].sort((a, b) => b.descuento - a.descuento || a.precio - b.precio);
}

function crearProveedorApi({ token = '', clientId = '', clientSecret = '', resultados = 8, fetch = globalThis.fetch } = {}) {
  let tokenActual = token || null;
  let venceEn = token ? Number.POSITIVE_INFINITY : 0;
  const puedeRenovar = Boolean(clientId && clientSecret);

  async function obtenerToken({ forzar = false } = {}) {
    if (!forzar && tokenActual && Date.now() < venceEn) return tokenActual;
    if (!puedeRenovar) {
      if (tokenActual) return tokenActual;
      throw new ErrorML('No hay token de Mercado Libre configurado', { codigo: 'sin_token' });
    }
    let r;
    try {
      r = await fetch(`${BASE}/oauth/token`, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
        body: new URLSearchParams({ grant_type: 'client_credentials', client_id: clientId, client_secret: clientSecret }),
        signal: AbortSignal.timeout(15_000),
      });
    } catch (e) {
      throw new ErrorML('No se pudo conectar con Mercado Libre', { codigo: 'red', detalle: e.message });
    }
    if (!r.ok) {
      throw new ErrorML('Mercado Libre rechazó las credenciales de la app', {
        codigo: 'token',
        status: r.status,
        detalle: await r.text().catch(() => ''),
      });
    }
    const datos = await r.json();
    tokenActual = datos.access_token;
    // Se renueva 5 minutos antes de que venza (dura 6 h).
    venceEn = Date.now() + Math.max(60, (datos.expires_in || 21_600) - 300) * 1000;
    return tokenActual;
  }

  async function pedir(ruta, params, reintento = false) {
    const url = new URL(BASE + ruta);
    for (const [k, v] of Object.entries(params)) if (v != null && v !== '') url.searchParams.set(k, v);

    const tk = await obtenerToken();
    let r;
    try {
      r = await fetch(url, {
        headers: { accept: 'application/json', authorization: `Bearer ${tk}` },
        signal: AbortSignal.timeout(15_000),
      });
    } catch (e) {
      throw new ErrorML('No se pudo conectar con Mercado Libre', { codigo: 'red', detalle: e.message });
    }

    if (r.status === 401 && puedeRenovar && !reintento) {
      await obtenerToken({ forzar: true });
      return pedir(ruta, params, true);
    }
    if (r.ok) return r.json();

    const detalle = await r.text().catch(() => '');
    if (r.status === 401) throw new ErrorML('El token de Mercado Libre venció o no es válido', { codigo: 'token', status: 401, detalle });
    // 403 con "PolicyAgent": token válido, pero la app no tiene habilitada la búsqueda.
    // 403 sin eso: token inválido o vencido.
    if (r.status === 403 && /PA_UNAUTHORIZED|PolicyAgent/.test(detalle)) {
      throw new ErrorML('La app de Mercado Libre no tiene permiso para buscar (bloqueo por políticas)', { codigo: 'bloqueado', status: 403, detalle });
    }
    if (r.status === 403) throw new ErrorML('Mercado Libre rechazó la búsqueda: token inválido o vencido', { codigo: 'bloqueado', status: 403, detalle });
    if (r.status === 429) throw new ErrorML('Demasiadas consultas a Mercado Libre, esperá un momento', { codigo: 'limite', status: 429, detalle });
    throw new ErrorML(`Mercado Libre respondió ${r.status}`, { codigo: 'http', status: r.status, detalle });
  }

  // Busca ofertas en tres pasos, de la más "oferta" a la menos:
  //   1. Ofertas del día (lo que hacía el bot en 2023).
  //   2. Cualquier publicación con descuento.
  //   3. Si no hay nada con descuento, las más baratas, avisando que no son ofertas.
  async function buscarOfertas({ producto, min = null, max = null, sitio = 'MLA' }) {
    const base = { q: producto, limit: 50, condition: 'new' };
    if (min != null || max != null) base.price = `${min ?? '*'}-${max ?? '*'}`;

    const intentos = [
      { fuente: 'oferta_del_dia', extra: { promotion_type: 'deal_of_the_day' } },
      { fuente: 'con_descuento', extra: { discount: '5-100' } },
      { fuente: 'sin_descuento', extra: { sort: 'price_asc' } },
    ];

    for (const { fuente, extra } of intentos) {
      const datos = await pedir(`/sites/${sitio}/search`, { ...base, ...extra });
      const items = (datos.results || []).map(normalizarItem);
      if (items.length) {
        const ordenados = fuente === 'sin_descuento' ? items : ordenarOfertas(items);
        return { fuente, total: datos.paging?.total ?? items.length, items: ordenados.slice(0, resultados) };
      }
    }
    return { fuente: 'nada', total: 0, items: [] };
  }

  return { nombre: 'api', buscarOfertas, obtenerToken };
}

module.exports = { crearProveedorApi, ErrorML, normalizarItem, ordenarOfertas, BASE };
