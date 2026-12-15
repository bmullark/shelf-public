jest.mock('../middleware/auth', () => ({ authenticate: (req, res, next) => { req.user = { _id: 'u1', isAdmin: req.headers['x-admin'] === '1' }; next(); } }));
jest.mock('../controllers/ticketController', () => new Proxy({}, { get: () => (req, res) => res.status(200).json({ ok: true }) }));

const express = require('express');
const request = require('supertest');
const ticketsRouter = require('./tickets');

const app = express().use(express.json()).use('/tickets', ticketsRouter);
const report = (overrides = {}) => ({ title: 'Calendar crashes', context: { platform: 'web' }, ...overrides });

describe('POST /tickets validation', () => {
  it('accepts a short report', async () => {
    expect((await request(app).post('/tickets').send(report({ severity: 'blocking', description: 'Tapped Calendar' }))).status).toBe(200);
  });

  it.each([
    ['a missing title', { title: '' }],
    ['an unknown platform', { context: { platform: 'windows' } }],
    ['an unknown severity', { severity: 'apocalyptic' }],
    ['an over-long description', { description: 'x'.repeat(5001) }],
  ])('rejects %s', async (_label, overrides) => {
    expect((await request(app).post('/tickets').send(report(overrides))).status).toBe(400);
  });
});

describe('GET /tickets', () => {
  it('is for admins only', async () => {
    expect((await request(app).get('/tickets')).status).toBe(403);
    expect((await request(app).get('/tickets').set('x-admin', '1')).status).toBe(200);
  });
});
