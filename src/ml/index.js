// Elige de dónde salen las ofertas según la configuración.
const { crearProveedorApi } = require('./api');
const { crearProveedorDemo } = require('./demo');

function crearProveedor(configMl) {
  if (configMl.modo === 'api') return crearProveedorApi(configMl);
  return crearProveedorDemo(configMl);
}

module.exports = { crearProveedor };
