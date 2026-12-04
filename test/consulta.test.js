const test = require('node:test');
const assert = require('node:assert/strict');
const { interpretarConsulta } = require('../src/bot/consulta');
const { parsePrecio, parseRango } = require('../src/ml/precios');
const { buscarSitio } = require('../src/ml/sitios');

test('precios escritos a mano', () => {
  assert.equal(parsePrecio('5000'), 5000);
  assert.equal(parsePrecio('5.000'), 5000);
  assert.equal(parsePrecio('$ 2.300.000'), 2300000);
  assert.equal(parsePrecio('500k'), 500000);
  assert.equal(parsePrecio('500 mil'), 500000);
  assert.equal(parsePrecio('1,5m'), 1500000);
  assert.equal(parsePrecio('1.5m'), 1500000);
  assert.equal(parsePrecio('2 palos'), 2000000);
  assert.equal(parsePrecio('128gb'), null);
  assert.equal(parsePrecio('argentina'), null);
});

test('rangos de precio', () => {
  assert.deepEqual(parseRango('300000'), { min: 300000, max: null });
  assert.deepEqual(parseRango('300k-800k'), { min: 300000, max: 800000 });
  assert.deepEqual(parseRango('300 mil a 800 mil'), { min: 300000, max: 800000 });
  assert.deepEqual(parseRango('800k-300k'), { min: 300000, max: 800000 });
  assert.deepEqual(parseRango('hasta 500k'), { min: null, max: 500000 });
  assert.deepEqual(parseRango('-500k'), { min: null, max: 500000 });
  assert.deepEqual(parseRango('desde 1m'), { min: 1000000, max: null });
});

test('países por nombre, alias o código', () => {
  assert.equal(buscarSitio('Argentina').id, 'MLA');
  assert.equal(buscarSitio('MÉXICO').id, 'MLM');
  assert.equal(buscarSitio('mexico').id, 'MLM');
  assert.equal(buscarSitio('uy').id, 'MLU');
  assert.equal(buscarSitio('MLB').id, 'MLB');
  assert.equal(buscarSitio('república dominicana').id, 'MRD');
  assert.equal(buscarSitio('narnia'), null);
});

test('consulta nueva con |', () => {
  const r = interpretarConsulta('notebook lenovo | 300k-800k | uruguay');
  assert.deepEqual(r.consulta, { producto: 'notebook lenovo', min: 300000, max: 800000, sitio: 'MLU' });
});

test('consulta estilo 2023 con guiones', () => {
  assert.deepEqual(interpretarConsulta('iphone - 5000 - Argentina').consulta, { producto: 'iphone', min: 5000, max: null, sitio: 'MLA' });
  assert.deepEqual(interpretarConsulta('iphone-5000-Argentina').consulta, { producto: 'iphone', min: 5000, max: null, sitio: 'MLA' });
});

test('solo producto usa el país por defecto', () => {
  assert.deepEqual(interpretarConsulta('notebook', 'MLC').consulta, { producto: 'notebook', min: null, max: null, sitio: 'MLC' });
  // Un guion dentro del nombre ya no rompe la búsqueda.
  assert.equal(interpretarConsulta('Sony WH-1000XM5').consulta.producto, 'Sony WH-1000XM5');
});

test('país y precio en cualquier orden', () => {
  assert.deepEqual(interpretarConsulta('tv | chile | hasta 300k').consulta, { producto: 'tv', min: null, max: 300000, sitio: 'MLC' });
});

test('errores claros', () => {
  assert.equal(interpretarConsulta('').error, 'falta_producto');
  assert.equal(interpretarConsulta('x').error, 'producto_corto');
  const r = interpretarConsulta('iphone | 128gb');
  assert.equal(r.error, 'parte_desconocida');
  assert.equal(r.parte, '128gb');
});
