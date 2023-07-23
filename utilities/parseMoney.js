const {MoneyError} = require('./errors/MoneyError.js');

function parseMoney({money, currency}) {
    switch (currency) {
        case 'ARS':
            return `$${money}`;
        case 'USD':
            return `U$D${money}`;
        case 'UYU':
            return `$${money}UYU`;
        case 'BRL':
            return `R$${money}`;
        case 'CLP':
            return `$${money}CLP`;
        case 'COP':
            return `$${money}COP`;
        case 'MXN':
            return `$${money}MXN`;
        case 'VES':
            return `U$D${money}`;
        default:
            return `$${money}`;
    }
}

module.exports = {
    parseMoney,
};