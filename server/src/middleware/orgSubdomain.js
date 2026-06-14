const { Organization } = require('../models');
const { asyncHandler, AppError } = require('./errorHandler');

/**
 * Middleware to identify organization from subdomain
 * Supports: subdomain.localhost:port, subdomain.yourdomain.com
 */
const identifyOrganization = asyncHandler(async (req, res, next) => {
    const host = req.headers.host;
    const orgSlugHeader = req.headers['x-organization-slug'];

    let subdomain = '';

    if (orgSlugHeader) {
        subdomain = orgSlugHeader;
    } else if (host) {
        // Split host to find subdomain
        // localhost:5001 -> ['localhost', '5001']
        // school1.localhost:5001 -> ['school1', 'localhost', '5001']
        // school1.example.com -> ['school1', 'example', 'com']
        const parts = host.split('.');

        // Logic for handling different environments
        if (parts.length > 2) {
            // subdomain.domain.com or subdomain.localhost:port
            subdomain = parts[0];
        } else if (parts.length === 2 && parts[1].includes('localhost')) {
            // subdomain.localhost
            subdomain = parts[0];
        }
    }

    if (subdomain && !['www', 'api', 'admin'].includes(subdomain.toLowerCase())) {
        const org = await Organization.findOne({
            $or: [
                { subdomain: subdomain.toLowerCase() },
                { slug: subdomain.toLowerCase() }
            ],
            status: 'active'
        });
        if (org) {
            req.org = org;
            // Also set req.org_id for compatibility with existing controllers
            req.org_id = org._id;
        }
    }

    next();
});

module.exports = { identifyOrganization };
