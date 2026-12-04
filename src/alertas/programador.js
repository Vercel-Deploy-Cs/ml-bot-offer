// Aviso diario: a la hora configurada (por defecto 09:00 de Argentina) revisa
// cada alerta y manda las ofertas por Telegram y, si hay mail, por mail.
//
// Cada alerta guarda el día en que se mandó ("ultimoDia"). Así, si el bot se
// reinicia o estuvo apagado a las 9, al volver manda las que faltan de hoy
// y nunca manda dos veces el mismo día.

// Fecha y hora en la zona dada: { dia: '2026-12-04', hhmm: '09:00' }
function ahoraEnZona(fecha, zona) {
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: zona,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(fecha)
      .map((p) => [p.type, p.value]),
  );
  return { dia: `${partes.year}-${partes.month}-${partes.day}`, hhmm: `${partes.hour}:${partes.minute}` };
}

function crearProgramador({ hora, zona, almacen, revisarAlerta, ahora = () => new Date(), cadaMs = 60_000 }) {
  let corriendo = false;
  let timer = null;

  async function tick() {
    if (corriendo) return;
    const { dia, hhmm } = ahoraEnZona(ahora(), zona);
    if (hhmm < hora) return;

    corriendo = true;
    try {
      const pendientes = (await almacen.listarTodas()).filter((a) => a.ultimoDia !== dia);
      for (const alerta of pendientes) {
        try {
          const cambios = await revisarAlerta(alerta);
          await almacen.actualizar(alerta.id, { ultimoDia: dia, ...cambios });
        } catch (e) {
          // Si falla Mercado Libre, se reintenta en el próximo minuto.
          console.error(`[alertas] falló la alerta ${alerta.id}:`, e.message);
          if (e.codigo === 'bloqueado' || e.codigo === 'sin_token' || e.codigo === 'token') break;
        }
      }
    } finally {
      corriendo = false;
    }
  }

  return {
    iniciar() {
      timer = setInterval(() => tick().catch((e) => console.error('[alertas]', e)), cadaMs);
      tick().catch((e) => console.error('[alertas]', e));
    },
    detener() {
      clearInterval(timer);
    },
    tick,
  };
}

module.exports = { crearProgramador, ahoraEnZona };
