class MoneyError extends Error {
    constructor(message) {
        super(message);
        this.name = "MoneyError";
    }
}

module.exports = {
    MoneyError,
};