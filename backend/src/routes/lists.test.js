jest.mock('../middleware/auth', () => ({ authenticate: (req, res, next) => next() }));
jest.mock(
  '../controllers/listController',
  () => new Proxy({}, { get: () => (req, res) => res.status(201).json({ ok: true }) })
);
jest.mock(
  '../controllers/listLifecycleController',
  () => new Proxy({}, { get: () => (req, res) => res.status(201).json({ ok: true }) })
);
jest.mock(
  '../controllers/listMemberController',
  () => new Proxy({}, { get: () => (req, res) => res.status(201).json({ ok: true }) })
);
jest.mock(
  '../controllers/listActionController',
  () => new Proxy({}, { get: () => (req, res) => res.status(201).json({ ok: true }) })
);

jest.mock(
  '../controllers/eventPeopleController',
  () => new Proxy({}, { get: () => (req, res) => res.status(200).json({ ok: true }) })
);
jest.mock(
  '../controllers/subListController',
  () => new Proxy({}, { get: () => (req, res) => res.status(200).json({ ok: true }) })
);

const express = require('express');
const request = require('supertest');
const listsRouter = require('./lists');
const { LIST_TYPES } = require('../config/listTypes');
const List = require('../models/List');

const app = express().use(express.json()).use('/lists', listsRouter);

describe('POST /lists validation', () => {
  it.each(LIST_TYPES)('accepts type %s', async (type) => {
    const res = await request(app).post('/lists').send({ name: 'My list', type, deadline: null, settings: { weeklyQuota: 3 } });
    expect(res.status).toBe(201);
  });

  it('rejects an unknown type', async () => {
    const res = await request(app).post('/lists').send({ name: 'My list', type: 'nope' });
    expect(res.status).toBe(400);
  });

  it('matches the model enum', () => {
    expect(List.schema.path('type').enumValues).toEqual(LIST_TYPES);
  });
});

describe('GET /lists', () => {
  it('takes archived=true|false only', async () => {
    expect((await request(app).get('/lists?archived=yes')).status).toBe(400);
    expect((await request(app).get('/lists?archived=true')).status).toBe(201);
  });
});

describe('event people & sub-list validation', () => {
  const id = '64b000000000000000000001';
  const user = '64b000000000000000000002';

  it('needs userIds or a groupId to add people', async () => {
    expect((await request(app).post(`/lists/${id}/people`).send({})).status).toBe(400);
    expect((await request(app).post(`/lists/${id}/people`).send({ userIds: ['nope'] })).status).toBe(400);
    expect((await request(app).post(`/lists/${id}/people`).send({ userIds: [user] })).status).toBe(200);
    expect((await request(app).post(`/lists/${id}/people`).send({ groupId: user })).status).toBe(200);
  });

  it('only takes a real reply; "invited" is not one', async () => {
    expect((await request(app).put(`/lists/${id}/attendance`).send({ status: 'invited' })).status).toBe(400);
    expect((await request(app).put(`/lists/${id}/attendance`).send({ status: 'maybe' })).status).toBe(200);
  });

  it('sub-lists need a name and an allowed type', async () => {
    expect((await request(app).post(`/lists/${id}/sub-lists`).send({ name: ' ' })).status).toBe(400);
    expect((await request(app).post(`/lists/${id}/sub-lists`).send({ name: 'Bring', type: 'guests' })).status).toBe(400);
    expect((await request(app).post(`/lists/${id}/sub-lists`).send({ name: 'Moving day', type: 'event', deadline: 'soon' })).status).toBe(400);
    expect((await request(app).post(`/lists/${id}/sub-lists`).send({ name: 'Moving day', type: 'event', deadline: '2026-12-20T09:00:00.000Z', allDay: false })).status).toBe(200);
    expect((await request(app).post(`/lists/${id}/sub-lists`).send({ name: 'Shopping', type: 'shopping', isPrivate: true })).status).toBe(200);
  });

  it('admin toggle needs a boolean', async () => {
    expect((await request(app).put(`/lists/${id}/people/${user}/admin`).send({ admin: 'yes' })).status).toBe(400);
    expect((await request(app).put(`/lists/${id}/people/${user}/admin`).send({ admin: true })).status).toBe(200);
  });
});
