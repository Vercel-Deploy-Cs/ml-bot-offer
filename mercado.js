const axios = require("axios");
const {NoContentError} = require("./utilities/errors/NoContentError.js");

async function fetchProducts({ product, price, site }) {
    try {
        // const site = "MLA"; // Replace with the desired MercadoLibre site
        const pageSize = 10; // Number of items per page

        const response = await axios.get(
            `https://api.mercadolibre.com/sites/${site}/search`,
            {
                params: {
                    promotion_type: "deal_of_the_day",
                    limit: pageSize,
                    sort: "price_asc", // Set the desired sorting
                    condition: "new", // Set the desired condition
                    q: product,
                    price: `${price}-999999999999`, //the number is exagerated to get all the products, maybe there is something better than doing this
                },
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${process.env.MELI_ACCESS_TOKEN}`,
                },
            }
        );

        if(response.data.results.length === 0) throw NoContentError('No se encontraron resultados para tu búsqueda')

        const products = response.data.results.map((product) => {
            return {
                id: product.id,
                title: product.title,
                price: product.price,
                permalink: product.permalink,
                currency: product.currency_id,
            };
        });

        return products;
    } catch (error) { 
        throw new NoContentError('Error en la busqueda. Revise los campos ingresados e intente nuevamente')
    }
}

module.exports = {
    fetchProducts,
};

