const NodeCache = require('node-cache');

// Standard TTL: 1 hour (3600 seconds)
const cache = new NodeCache({ stdTTL: 3600, checkperiod: 600 });

const getCache = (key) => {
    return cache.get(key);
};

const setCache = (key, value, ttl = 3600) => {
    return cache.set(key, value, ttl);
};

const deleteCache = (key) => {
    return cache.del(key);
};

const flushCache = () => {
    return cache.flushAll();
};

const getStats = () => {
    return cache.getStats();
};

module.exports = {
    getCache,
    setCache,
    deleteCache,
    flushCache,
    getStats,
    cache // Exporting raw cache if needed
};
