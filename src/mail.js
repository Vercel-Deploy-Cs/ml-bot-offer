// Envío de mails de las alertas. Opcional: sin SMTP_USER/SMTP_PASS no manda nada.
const { escapar, describirConsulta } = require('./bot/formato');
const { formatearPrecio } = require('./ml/precios');

function crearMailer(configMail) {
  if (!configMail.user || !configMail.pass) return null;

  const nodemailer = require('nodemailer');
  const transporte = configMail.host
    ? nodemailer.createTransport({
        host: configMail.host,
        port: configMail.port,
        secure: configMail.port === 465,
        auth: { user: configMail.user, pass: configMail.pass },
      })
    : nodemailer.createTransport({ service: 'gmail', auth: { user: configMail.user, pass: configMail.pass } });

  return {
    async enviarAlerta(email, alerta, resultado) {
      const filas = resultado.items
        .map((it) => {
          const antes = it.precioOriginal
            ? ` <s style="color:#888">${formatearPrecio(it.precioOriginal, it.moneda)}</s> <b style="color:#00a650">−${it.descuento}%</b>`
            : '';
          return `<li style="margin-bottom:8px"><a href="${escapar(it.link)}">${escapar(it.titulo)}</a><br><b>${formatearPrecio(it.precio, it.moneda)}</b>${antes}</li>`;
        })
        .join('');
      await transporte.sendMail({
        from: configMail.from || configMail.user,
        to: email,
        subject: `Ofertas de hoy: ${alerta.producto}`,
        html:
          `<h2>Tus ofertas del día 🛒</h2><p>Búsqueda: ${describirConsulta(alerta)}</p>` +
          (resultado.demo ? '<p><i>Modo demo: precios de ejemplo.</i></p>' : '') +
          `<ol>${filas}</ol><p style="color:#888;font-size:12px">Para dejar de recibir este mail, mandá /alertas al bot y borrá la alerta.</p>`,
      });
    },
  };
}

module.exports = { crearMailer };
