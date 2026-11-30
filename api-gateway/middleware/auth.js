// middleware/auth.js
const jwt = require('jsonwebtoken');
const redis = require('../config/redis');

async function verifyToken(req, res, next) {
    // Defense-in-depth: never trust headers a client could have set themselves
    delete req.headers['x-user-id'];
    delete req.headers['x-internal-secret'];
    delete req.headers['x-token-jti'];
    delete req.headers['x-token-exp'];

    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Missing or malformed Authorization header' });
    }

    const token = authHeader.split(' ')[1];
    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });

    } catch (err) {
        req.log.warn({ reason: err.name }, 'token rejected');
        return res.status(401).json({ error: 'Invalid or expired token' });
    }
    let blacklisted;
    try {
        blacklisted = await redis.get(`blacklist:${decoded.jti}`);

    } catch (err) {
        req.log.error({ err }, 'redis unavailable during during token check');
        return res.status(503).json({ error: 'Authentication temporarily unavailable' });
    }
    if (blacklisted) {
        return res.status(401).json({ error: 'Invalid or expired session' });
    }

    req.headers['x-user-id'] = decoded.id;
    req.headers['x-internal-secret'] = process.env.INTERNAL_SECRET;
    req.headers['x-token-jti'] = decoded.jti;
    req.headers['x-token-exp'] = decoded.exp;


    next();



}

module.exports = verifyToken;