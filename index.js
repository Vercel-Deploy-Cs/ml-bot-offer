const TelegramBot = require("node-telegram-bot-api");
const { fetchProducts } = require("./mercado.js");
const { parseMoney } = require("./utilities/parseMoney.js");
const { getIdCountry } = require("./utilities/country.js");
const { sendEmail } = require("./nodemailer/nodemailer.js");
const Alert = require('./models/Alert.js');
const { NoContentError } = require("./utilities/errors/NoContentError.js");
const { EmailError } = require("./utilities/errors/EmailError.js");
require("dotenv").config();
require('./database.js')

let last_offer_params = []

const bot = new TelegramBot(process.env.BOT_TOKEN, { polling: true });

bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id;

    bot.sendMessage(chatId, '¡Hola! Soy tu bot de Ofertas de MercadoLibre. \n\n' +
    'Comandos disponibles: \n\n'+
    '/ml <Producto> - <PrecioMinímo> - <País> \n\n'+
    'Te va a dar los mensajes con las ofertas del día de MercadoLibre (respetar guiones) \n\n'+
    '/alert <Email> \n\n'+
    'Se va a setear una alerta diaria para el producto que buscaste con aviso al mail y Telegram \n\n' +
    '/dev \n\n'+
    'Te va a dar datos extras del Desarrollador \n\n'+
    '/info \n\n'+
    'Te va a dar información extra sobre mí funcionamiento');
});

bot.onText(/\/sayhello/, (msg) => {
    const chatId = msg.chat.id;
    bot.sendMessage(chatId, "Hola, ¿cómo estás?");
});

bot.onText(/\/ml (.+)/, async (msg, match) => {
    const chatId = msg.chat.id;
    const fullParamString = match[1];
    // Split the parameters using the "-" delimiter
    const params = fullParamString.split("-").map((param) => param.trim());
    last_offer_params = params

    if (params.length < 3) {
        bot.sendMessage(chatId, 'Debes ingresar 3 campos en orden: producto, precioMínimo y país \n\n Ejemplo: /ml <b>iphone - 5000 - Argentina</b> \n\n No olvides respetar los guiones entre los campos', { parse_mode: 'HTML' });
        return;
    }
    const product = params[0]
    const price = params[1]
    const country = params[2]
    const id_country = getIdCountry({ country: country })

    const response = await fetchProducts({ product: product, price: price, site: id_country })

    await bot.sendMessage(chatId, `Buscando ofertas para ${product}...\n\n`);

    Promise.all(response.map((product,index) => {
        if (index === 0) last_offer_params.push(product.currency)
        bot.sendMessage(chatId, `${product.title}  \n\n<b>${parseMoney({ money: product.price, currency: product.currency })}</b>  \n\n${product.permalink}`, { parse_mode: 'HTML' });
    })).then(() => {
        bot.sendMessage(chatId, '¡Listo! \n\n ¿Te gustaría setear una alerta diaria para este producto? utiliza el comando \n\n /alert <Email>');
    }).catch((error) => {
        console.log(error)
        bot.sendMessage(chatId, 'No se encontró una busqueda previa, ejecute el comando /ml previamente o /info para más información');
    })    
});

bot.onText(/\/alert (.+)/, async (msg, match) => {
    const chatId = msg.chat.id;
    try {
        const email = match[1];
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (!emailRegex.test(email)) throw new EmailError('No se encontró un email válido, ejecute el comando /alert <Email> previamente o /info para más información');
        if (last_offer_params.length < 3) throw new NoContentError('No se encontró una busqueda previa, consulte el comando /ml o /info para más información');

        const product = last_offer_params[0]
        const price = last_offer_params[1]
        const country = last_offer_params[2]
        const currency = last_offer_params[3]
        const site = getIdCountry({ country: country })

        createAlert({ email, product, price, country, site, chatId })

        bot.sendMessage(chatId, `¡Listo! Te enviaremos un email a ${email} con las ofertas diarias para ${product} en ${country} superiores a ${parseMoney({ money: price, currency: currency })}`);
    } catch (error) {
        if(error instanceof EmailError) {
            bot.sendMessage(chatId, 'No se detectó un mail valido, revise la sintaxis y vuelva a intentarlo');
            return;
        }
        bot.sendMessage(chatId, 'No se encontró una busqueda previa, ejecute el comando: \n /ml <Producto> - <PrecioMinímo> - <País> \n previamente o /info para más información');
    }
})

async function createAlert({ email, product, price, country, site, chatId }) {
    console.log('creando alerta')
    try {
        const alert = await Alert.create({ email, product, price, country, site, chatId, type: 'basic_alert' })
        console.log(alert)
    } catch (error) {
        console.log(error)
    }
}

bot.onText(/\/info/, (msg) => {
    const chatId = msg.chat.id;
    bot.sendMessage(chatId, '¡Hola! Soy tu bot de Ofertas de MercadoLibre. \n\n' + 
    'Puedes utilizar el comando /ml para buscar ofertas de productos en MercadoLibre. \n\n' + 
    '/ml <Producto> - <PrecioMinímo> - <País>\n' +
    'Ejemplo:\n' +
    '/ml iphone - 5000 - Argentina \n' + 
    'No olvides respetar los guiones entre los campos\n' +
    '/alert <Email> \nPosterior a la busqueda podes usar para setear una alerta diaria (9:00 am GTM-3)\n'+
    'tanto a tu email como a este Chat.\n' +
    '/dev\n' +
    'Te va a dar datos extras del Desarrollador\n' +
    '¡Espero que te sea útil!\n');
});

bot.onText(/\/dev/, (msg) => {
    const chatId = msg.chat.id;
    bot.sendMessage(chatId, '¡Hola!\n\n' +
    'Desarrollado por Carlos Joel Saldaña \n\n' +
    'Github: github.com/CarlosSalda \n\n')
});
// bot.onText(/\/ml (.+)/, async (msg, match) => {
//     const chatId = msg.chat.id;
//     const fullParamString = match[1];
//     // Split the parameters using the "-" delimiter
//     const params = fullParamString.split("-").map((param) => param.trim());

//     if(params.length < 3) {
//         bot.sendMessage(chatId, 'Debes ingresar 3 campos en orden: producto, precioMínimo y país \n\n Ejemplo: /ml <b>iphone - 5000 - Argentina</b> \n\n No olvides respetar los guiones entre los campos', {parse_mode: 'HTML'});
//         return;
//     }
//     const product = params[0]
//     const price = params[1]
//     const country = params[2]
//     const id_country = getIdCountry({ country: country })



//     bot.sendMessage(chatId, '¡Listo! \n\n ¿Te gustaría setear una alerta diaria para este producto? utiliza el comando \n\n /alerta <producto> - <precioMínimo> - <país>');
// });

// Inicia el bot
bot.on("polling_error", (error) => {
    console.log(error);
});

console.log("Bot running...");
