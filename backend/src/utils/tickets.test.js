jest.mock('../models/Ticket', () => ({ create: jest.fn(), countDocuments: jest.fn(), findOneAndUpdate: jest.fn() }));
jest.mock('../models/Counter', () => ({ next: jest.fn() }));

const Ticket = require('../models/Ticket');
const Counter = require('../models/Counter');
const {
  toTriageTicket,
  claimableFilter,
  tooManyRecentTickets,
  createTicket,
  claimTickets,
  recordAssessment,
  recordFix,
} = require('./tickets');
const { CLAIM_TIMEOUT_MS } = require('../config/tickets');

beforeEach(() => jest.clearAllMocks());

const stored = {
  number: 7,
  title: 'Calendar crashes',
  description: 'Opened calendar',
  expected: 'See my week',
  severity: 'blocking',
  reporter: 'user-1',
  context: { platform: 'ios', appVersion: '1.0.0', screen: 'Calendar', device: 'iOS 18' },
  status: 'new',
  assessment: {},
  fix: {},
  createdAt: 'then',
};

describe('toTriageTicket', () => {
  it('leaves out who reported it', () => {
    const t = toTriageTicket(stored);
    expect(t).not.toHaveProperty('reporter');
    expect(t).toMatchObject({ number: 7, title: 'Calendar crashes', assessment: null, fix: null });
  });
});

describe('claimableFilter', () => {
  it('matches new tickets and claims older than the timeout', () => {
    const now = new Date('2026-12-04T12:00:00Z');
    expect(claimableFilter(now)).toEqual({
      $or: [{ status: 'new' }, { status: 'triaging', claimedAt: { $lt: new Date(now.getTime() - CLAIM_TIMEOUT_MS) } }],
    });
  });
});

describe('createTicket', () => {
  it('numbers tickets from the counter and records who reported it', async () => {
    Counter.next.mockResolvedValue(12);
    Ticket.create.mockImplementation(async (doc) => doc);
    const t = await createTicket({ reporterId: 'u1', title: 'x', context: { platform: 'web' } });
    expect(Counter.next).toHaveBeenCalledWith('ticket');
    expect(t).toMatchObject({ number: 12, reporter: 'u1', events: [{ type: 'reported', by: 'reporter' }] });
  });

  it('limits reports per day', async () => {
    Ticket.countDocuments.mockResolvedValue(10);
    expect(await tooManyRecentTickets('u1')).toBe(true);
    Ticket.countDocuments.mockResolvedValue(9);
    expect(await tooManyRecentTickets('u1')).toBe(false);
  });
});

describe('claimTickets', () => {
  it('claims one at a time, oldest first, until none are left', async () => {
    Ticket.findOneAndUpdate.mockResolvedValueOnce({ number: 1 }).mockResolvedValueOnce({ number: 2 }).mockResolvedValueOnce(null);
    const claimed = await claimTickets({ limit: 5, by: 'claude-api' });
    expect(claimed.map((t) => t.number)).toEqual([1, 2]);
    const [, update, options] = Ticket.findOneAndUpdate.mock.calls[0];
    expect(update.$set.status).toBe('triaging');
    expect(options).toMatchObject({ sort: { number: 1 } });
  });
});

describe('recordAssessment', () => {
  it('sets the verdict as the status and releases the claim', async () => {
    Ticket.findOneAndUpdate.mockResolvedValue({});
    await recordAssessment(7, { verdict: 'valid', summary: 'Real crash', assessedBy: 'claude-code' });
    const [filter, update] = Ticket.findOneAndUpdate.mock.calls[0];
    expect(filter.status.$in).not.toContain('fixed');
    expect(update.$set).toMatchObject({ status: 'valid', claimedAt: null, 'assessment': expect.objectContaining({ verdict: 'valid', assessedBy: 'claude-code' }) });
  });
});

describe('recordFix', () => {
  it('moves the ticket to fix_proposed once a PR exists', async () => {
    Ticket.findOneAndUpdate.mockResolvedValue({});
    await recordFix(7, { prUrl: 'https://github.com/o/r/pull/3', by: 'claude-code' });
    expect(Ticket.findOneAndUpdate.mock.calls[0][1].$set).toMatchObject({ status: 'fix_proposed', 'fix.prUrl': 'https://github.com/o/r/pull/3' });
  });

  it('only records the issue when there is no PR yet', async () => {
    Ticket.findOneAndUpdate.mockResolvedValue({});
    await recordFix(7, { issueUrl: 'https://github.com/o/r/issues/9', by: 'claude-api' });
    expect(Ticket.findOneAndUpdate.mock.calls[0][1].$set).not.toHaveProperty('status');
  });
});
