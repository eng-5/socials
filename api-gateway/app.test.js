jest.mock('./config/redis', () => ({
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn()
}));
jest.mock('http-proxy-middleware', () => ({
    createProxyMiddleware: () => (req, res, next) => next()
}))
process.env.JWT_SECRET = 'test-secret';
process.env.INTERNAL_SECRET = 'test-internal';
process.env.FRONTEND_URL = 'http://localhost:5173';
process.env.USER_SERVICE_URL = 'http://localhost:9';
process.env.CONTENT_SERVICE_URL = 'http://localhost:9';

const request = require('supertest');
const { createApp } = require('./app');
const { createProxyMiddleware } = require('http-proxy-middleware');

test('rate limits each forwarded client IP separately', async () => {
    const app = createApp({ rateLimitMax: 2 });
    const hit = (ip) => request(app).get('/health').set('X-Forwarded-For', ip);

    expect((await hit('1.1.1.1')).status).toBe(200);
    expect((await hit('1.1.1.1')).status).toBe(200);
    expect((await hit('1.1.1.1')).status).toBe(429);
    expect((await hit('2.2.2.2')).status).toBe(200);
})