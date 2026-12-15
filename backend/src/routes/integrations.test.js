jest.mock('../middleware/integrationAuth', () => ({ requireIntegrationScope: () => (req, res, next) => next() }));
jest.mock('../controllers/guestListController', () => ({ syncGuests: (req, res) => res.json({ ok: true, guests: req.body.guests }) }));

const express = require('express');
const request = require('supertest');
const integrationsRouter = require('./integrations');

const app = express().use(express.json()).use('/integrations', integrationsRouter);
const guest = (overrides = {}) => ({ externalId: 'wedding-guest-1', name: 'Aoife Murphy', status: 'yes', ...overrides });

describe('PUT /integrations/guests validation', () => {
  it('accepts a minimal row and the optional fields', async () => {
    const res = await request(app).put('/integrations/guests').send({
      guests: [guest(), guest({ externalId: 'wedding-guest-2', status: 'pending', party: 'The Murphys', dayAfter: false, dietary: null, note: 'Hi!', respondedAt: '2026-12-01T10:00:00.000Z' })],
    });
    expect(res.status).toBe(200);
  });

  it.each([
    ['an empty batch', { guests: [] }],
    ['a missing externalId', { guests: [guest({ externalId: ' ' })] }],
    ['a missing name', { guests: [guest({ name: undefined })] }],
    ['an unknown status', { guests: [guest({ status: 'maybe' })] }],
    ['a non-boolean dayAfter', { guests: [guest({ dayAfter: 'yes' })] }],
    ['a bad respondedAt', { guests: [guest({ respondedAt: 'last Tuesday' })] }],
    ['an over-long dietary note', { guests: [guest({ dietary: 'x'.repeat(501) })] }],
  ])('rejects %s', async (_label, body) => {
    const res = await request(app).put('/integrations/guests').send(body);
    expect(res.status).toBe(400);
  });
});
