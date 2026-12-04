// Proveedor "demo": datos de ejemplo para probar o mostrar el bot sin credenciales.
// Los precios son inventados. Los links llevan a la búsqueda real en Mercado Libre.
const { normalizar, sitioPorId } = require('./sitios');
const { ordenarOfertas } = require('./api');

const EJEMPLOS = [
  ['Notebook Lenovo IdeaPad 3 15" Ryzen 5 8GB 512GB SSD', 689_999, 899_999],
  ['Notebook HP 15 Intel Core i5 16GB 512GB SSD', 849_000, 1_049_000],
  ['Notebook Asus Vivobook Go 14 Celeron 4GB 128GB', 399_999, 459_999],
  ['Apple iPhone 15 128GB Negro', 1_499_999, 1_899_999],
  ['Apple iPhone 13 128GB Medianoche', 999_999, 1_199_999],
  ['Celular Samsung Galaxy A55 5G 256GB', 619_999, 749_999],
  ['Celular Motorola Moto G85 5G 256GB', 429_999, 529_999],
  ['Smart TV Samsung 55" 4K Crystal UHD', 699_999, 899_999],
  ['Smart TV LG 43" Full HD webOS', 429_999, 469_999],
  ['Auriculares Inalámbricos JBL Tune 520BT', 59_999, 84_999],
  ['Auriculares Sony WH-1000XM5 Cancelación de Ruido', 549_999, 649_999],
  ['Zapatillas Nike Revolution 7 Running', 89_999, 119_999],
  ['Zapatillas Adidas Duramo SL', 79_999, 99_999],
  ['Heladera Samsung No Frost 382L Inverter', 1_149_999, 1_349_999],
  ['Aire Acondicionado Split BGH 3000 Frío/Calor', 699_999, 799_999],
  ['Cafetera Express Philco 20 Bar', 129_999, 179_999],
  ['Bicicleta Rodado 29 Mountain Bike 21 Velocidades', 249_999, 319_999],
  ['Consola PlayStation 5 Slim 1TB', 999_999, 1_199_999],
];

function slug(texto) {
  return normalizar(texto).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function crearProveedorDemo({ resultados = 8 } = {}) {
  async function buscarOfertas({ producto, min = null, max = null, sitio = 'MLA' }) {
    const dominio = (sitioPorId(sitio) || sitioPorId('MLA')).dominio;
    const palabras = normalizar(producto).split(' ').filter((p) => p.length > 1);

    const items = EJEMPLOS.map(([titulo, precio, original], i) => ({
      id: `DEMO${i + 1}`,
      titulo,
      precio,
      precioOriginal: original,
      descuento: Math.round((1 - precio / original) * 100),
      moneda: 'ARS',
      link: `https://listado.${dominio}/${slug(titulo)}`,
      envioGratis: precio > 100_000,
    }))
      .filter((it) => palabras.every((p) => normalizar(it.titulo).includes(p)))
      .filter((it) => (min == null || it.precio >= min) && (max == null || it.precio <= max));

    const ordenados = ordenarOfertas(items);
    return {
      fuente: ordenados.length ? 'con_descuento' : 'nada',
      total: ordenados.length,
      items: ordenados.slice(0, resultados),
      demo: true,
    };
  }

  return { nombre: 'demo', buscarOfertas };
}

module.exports = { crearProveedorDemo, EJEMPLOS };
