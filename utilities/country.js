const {CountryError} = require('./errors/CountryError');

function getIdCountry({ country }) {
    const lowered = country.toLowerCase();
    switch (lowered) {
        case 'argentina':
            return `MLA`;
        case 'brasil':
            return `MLB`;
        case 'chile':
            return `MLC`;
        case 'colombia':
            return `MCO`;
        case 'ecuador':
            return `MEC`;
        case 'méxico':
            return `MLM`;
        case 'mexico':
            return `MLM`;
        case 'uruguay':
            return `MLU`;
        case 'venezuela':
            return `MLV`;
        default:
            throw CountryError('El país ingresado no es válido, o mi creador no lo ha agregado aún.');
    }
}

module.exports = {
    getIdCountry,    
};