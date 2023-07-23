const {Schema, model} = require('mongoose');

const alertSchema = new Schema({
    email: {
        type: String,
        required: true,
        unique: true
    },
    product: {
        type: String,
        required: true
    },
    price: {
        type: String,
        required: true
    },
    country: {
        type: String,
        required: true
    },
    site: {
        type: String,
        required: true
    },
    chatId: {
        type: String,
        required: true
    },
    type: {
        type: String,
        required: true
    }
},
{
    timestamps: true
})

module.exports = model('Alert', alertSchema)