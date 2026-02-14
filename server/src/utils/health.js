const os = require('os');
const mongoose = require('mongoose');
const cache = require('./cache');

const getSystemHealth = () => {
    const uptime = process.uptime();
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;

    return {
        uptime: Math.floor(uptime),
        memory: {
            total: (totalMem / (1024 * 1024 * 1024)).toFixed(2) + ' GB',
            used: (usedMem / (1024 * 1024 * 1024)).toFixed(2) + ' GB',
            percentage: ((usedMem / totalMem) * 100).toFixed(2) + '%'
        },
        cpu: {
            load: os.loadavg(),
            cores: os.cpus().length
        },
        database: {
            status: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
            poolSize: mongoose.connection.base.options.maxPoolSize || 'default'
        },
        cache: cache.getStats(),
        timestamp: new Date().toISOString()
    };
};

module.exports = { getSystemHealth };
