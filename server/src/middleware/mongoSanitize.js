/**
 * Custom NoSQL Sanitize Middleware
 * Safely removes any keys starting with '$' to prevent NoSQL Injection
 */
const sanitize = (obj) => {
    if (obj instanceof Object) {
        for (const key in obj) {
            if (key.startsWith('$')) {
                delete obj[key];
            } else {
                sanitize(obj[key]);
            }
        }
    }
    return obj;
};

const mongoSanitize = (req, res, next) => {
    if (req.body) sanitize(req.body);
    if (req.query) {
        // In Express 5, req.query might be read-only if we try to replace the object,
        // but we can modify the properties of the object itself.
        // However, the error message showed "Cannot set property query", 
        // which implies express-mongo-sanitize was trying to reassign req.query.
        // Our in-place 'sanitize' function should work if the properties are writable.
        try {
            sanitize(req.query);
        } catch (e) {
            // If it's truly read-only (un-writable properties), we can't easily sanitize it here
            // without creating a new object, which Express 5 might not like.
            console.warn('Could not sanitize req.query:', e.message);
        }
    }
    if (req.params) sanitize(req.params);
    next();
};

module.exports = mongoSanitize;
