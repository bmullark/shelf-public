jest.mock('../middleware/integrationAuth', () => ({ requireIntegrationScope: () => (req, res, next) => next() }));
jest.mock('../controllers/ticketTriageController', () => new Proxy({}, { get: () => (req, res) => res.status(200).json({ ok: true }) }));

const express = require('express');
const request = require('supertest');
const integrationsRouter = require('./integrations');

const app = express().use(express.json()).use('/integrations', integrationsRouter);
const assessment = (overrides = {}) => ({ verdict: 'valid', summary: 'Crash on empty week', assessedBy: 'claude-api', ...overrides });

describe('ticket triage validation', () => {
  it('accepts an assessment', async () => {
    expect((await request(app).put('/integrations/tickets/3/assessment').send(assessment({ confidence: 'high' }))).status).toBe(200);
  });

  it.each([
    ['an unknown verdict', assessment({ verdict: 'maybe' })],
    ['a missing summary', assessment({ summary: '' })],
    ['an unknown assessor', assessment({ assessedBy: 'someone' })],
  ])('rejects %s', async (_label, body) => {
    expect((await request(app).put('/integrations/tickets/3/assessment').send(body)).status).toBe(400);
  });

  it('only records https links for fixes', async () => {
    expect((await request(app).put('/integrations/tickets/3/fix').send({ prUrl: 'https://github.com/o/r/pull/1' })).status).toBe(200);
    expect((await request(app).put('/integrations/tickets/3/fix').send({ prUrl: 'javascript:alert(1)' })).status).toBe(400);
  });

  it('rejects a bad ticket number and an over-large claim', async () => {
    expect((await request(app).get('/integrations/tickets/abc')).status).toBe(400);
    expect((await request(app).post('/integrations/tickets/claim').send({ limit: 50 })).status).toBe(400);
  });

  it('only closes as fixed or closed', async () => {
    expect((await request(app).put('/integrations/tickets/3/status').send({ status: 'fixed' })).status).toBe(200);
    expect((await request(app).put('/integrations/tickets/3/status').send({ status: 'new' })).status).toBe(400);
  });
});
