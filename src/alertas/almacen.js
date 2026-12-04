// Dónde se guardan las alertas.
//   - Con MONGO_URI: en MongoDB (colección "alertas").
//   - Sin MONGO_URI: en un archivo JSON local (data/alertas.json).
// Las dos opciones tienen las mismas funciones, así el resto del bot no se entera.
//
// Una alerta: { id, chatId, email, producto, min, max, sitio, creada, ultimoDia, ultimosIds }
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const nuevoId = () => crypto.randomBytes(5).toString('hex');
const porFecha = (a, b) => String(a.creada).localeCompare(String(b.creada));

function crearAlmacenArchivo(archivo) {
  let cache = null;

  function leer() {
    if (cache) return cache;
    try {
      cache = JSON.parse(fs.readFileSync(archivo, 'utf8'));
    } catch (e) {
      if (e.code !== 'ENOENT') console.error(`[alertas] no se pudo leer ${archivo}:`, e.message);
      cache = [];
    }
    return cache;
  }

  function guardar() {
    fs.mkdirSync(path.dirname(archivo), { recursive: true });
    // Se escribe en un temporal y se renombra: si se corta la luz, no queda a medias.
    const tmp = `${archivo}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(cache, null, 2));
    fs.renameSync(tmp, archivo);
  }

  return {
    nombre: 'archivo',
    async crear(datos) {
      const alerta = { id: nuevoId(), creada: new Date().toISOString(), ultimoDia: null, ultimosIds: [], ...datos };
      leer().push(alerta);
      guardar();
      return alerta;
    },
    async listarPorChat(chatId) {
      return leer().filter((a) => String(a.chatId) === String(chatId)).sort(porFecha);
    },
    async listarTodas() {
      return [...leer()].sort(porFecha);
    },
    async borrar(id) {
      const antes = leer().length;
      cache = leer().filter((a) => a.id !== id);
      guardar();
      return cache.length < antes;
    },
    async actualizar(id, cambios) {
      const alerta = leer().find((a) => a.id === id);
      if (!alerta) return null;
      Object.assign(alerta, cambios);
      guardar();
      return alerta;
    },
  };
}

function crearAlmacenMongo(uri) {
  // Se carga solo si se usa, para que el bot ande sin Mongo instalado/configurado.
  const mongoose = require('mongoose');
  const esquema = new mongoose.Schema(
    {
      _id: { type: String, default: nuevoId },
      chatId: { type: String, required: true, index: true },
      email: { type: String, default: null },
      producto: { type: String, required: true },
      min: { type: Number, default: null },
      max: { type: Number, default: null },
      sitio: { type: String, required: true },
      creada: { type: String, default: () => new Date().toISOString() },
      ultimoDia: { type: String, default: null },
      ultimosIds: { type: [String], default: [] },
    },
    { versionKey: false },
  );
  const Alerta = mongoose.models.Alerta || mongoose.model('Alerta', esquema, 'alertas');
  const listo = mongoose.connect(uri).then(() => console.log('[alertas] MongoDB conectado'));

  const plano = (doc) => {
    if (!doc) return null;
    const { _id, ...resto } = doc;
    return { id: _id, ...resto };
  };

  return {
    nombre: 'mongo',
    async crear(datos) {
      await listo;
      const doc = await Alerta.create({ ...datos, chatId: String(datos.chatId) });
      return plano(doc.toObject());
    },
    async listarPorChat(chatId) {
      await listo;
      return (await Alerta.find({ chatId: String(chatId) }).sort({ creada: 1 }).lean()).map(plano);
    },
    async listarTodas() {
      await listo;
      return (await Alerta.find().sort({ creada: 1 }).lean()).map(plano);
    },
    async borrar(id) {
      await listo;
      return (await Alerta.deleteOne({ _id: id })).deletedCount > 0;
    },
    async actualizar(id, cambios) {
      await listo;
      return plano(await Alerta.findByIdAndUpdate(id, cambios, { returnDocument: 'after' }).lean());
    },
  };
}

function crearAlmacen({ mongoUri, archivoAlertas }) {
  return mongoUri ? crearAlmacenMongo(mongoUri) : crearAlmacenArchivo(archivoAlertas);
}

module.exports = { crearAlmacen, crearAlmacenArchivo };
