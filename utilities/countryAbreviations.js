const { CountryError } = require('./errors/CountryError');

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
        case 'méxico' || 'mexico':
            return `MLM`;
        case 'uruguay':
            return `MLU`;
        case 'venezuela':
            return `MLV`;
        case 'perú' || 'peru':
            return `MPE`;
        case 'paraguay':
            return `MPY`;
        case 'el salvador':
            return `MSV`;
        case 'bolivia':
            return `MBO`;
        case 'dominicana' || 'república dominicana' || 'republica dominicana':
            return `MRD`;
        case 'nicaragua':
            return `MNI`;
        case 'honduras':
            return `MHN`;
        case 'guatemala':
            return `MGT`;
        case 'cuba':
            return `MCU`;


        default:
            throw CountryError('El país ingresado no es válido, o el desarrollador no lo ha agregado aún.');
    }
}

module.exports = {
    getIdCountry,
};