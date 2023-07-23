const nodemailer = require('nodemailer');
const { EmailError } = require('../utilities/errors/EmailError.js');
require('dotenv').config();


async function sendEmail({ to, text,  }) {
    try {
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.GMAIL_NODEMAILER,
                pass: process.env.PASS_NODEMAILER
            }
        })

        const message = {
            to,
            subject: 'Alerta de precio Bot Telegram',
            html: `
            <h2>¡Hola recibiste tu alerta diaria de producto!</h2>
            <li> ${text} </li>
        `
        }

        const info = await transporter.sendMail(message)

    } catch (error) {
        console.log(error)
        throw new EmailError('Error al enviar el email')
    }
}

module.exports = {
    sendEmail,
};

// sendEmail({ to: 'carlosjoelsalda@gmail.com', text: 'hola' })