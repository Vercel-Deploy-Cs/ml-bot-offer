class CountryError extends Error {
    constructor(message) {
        super(message);
        this.name = "CountryError";
    }
}

module.exports = {
    CountryError,
};