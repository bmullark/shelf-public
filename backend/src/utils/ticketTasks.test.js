jest.mock('../models/List', () => ({ findOne: jest.fn() }));
jest.mock('../models/Task', () => ({ findOneAndUpdate: jest.fn() }));
jest.mock('../models/User', () => ({ findById: jest.fn() }));

const List = require('../models/List');
const Task = require('../models/Task');
const User = require('../models/User');
const { ticketTaskFields, syncTicketTask, syncTicketTaskSafely } = require('./ticketTasks');

const ticket = (overrides = {}) => ({
  _id: 't1',
  number: 12,
  title: 'Calendar is blank on Sundays',
  description: 'Opened the calendar',
  expected: '',
  severity: 'blocking',
  context: { platform: 'ios', appVersion: '1.0.0', screen: 'Calendar' },
  status: 'new',
  assessment: {},
  fix: {},
  ...overrides,
});
const supportList = () => List.findOne.mockReturnValue({ select: () => Promise.resolve({ _id: 'support', owner: 'admin' }) });
const ownerIs = (doc) => User.findById.mockReturnValue({ select: () => Promise.resolve(doc) });

beforeEach(() => jest.clearAllMocks());

describe('ticketTaskFields', () => {
  it('titles the task with the ticket number and ranks it by severity', () => {
    const f = ticketTaskFields(ticket());
    expect(f).toMatchObject({ title: '#12 Calendar is blank on Sundays', priority: 5 });
    expect(f).not.toHaveProperty('state');
    expect(f.description).toMatch(/^Ticket #12 · blocking · ios · v1.0.0 · Calendar\nStatus: Received/);
    expect(f.description).toMatch(/What they were doing: Opened the calendar/);
    expect(f.description).not.toMatch(/What they expected/);
    expect(ticketTaskFields(ticket({ description: '' })).description).toMatch(/Report \(written by the user\):\n\(no details given\)$/);
  });

  it('adds the triage summary and PR link as they arrive', () => {
    const f = ticketTaskFields(ticket({
      status: 'fix_proposed',
      assessment: { verdict: 'valid', summary: 'Sunday is dropped', suspectedArea: 'Calendar grid', assessedBy: 'claude-api' },
      fix: { issueUrl: 'https://github.com/o/r/issues/1', prUrl: 'https://github.com/o/r/pull/2' },
    }));
    expect(f.description).toMatch(/Status: Fix in review\nTriage \(claude-api\): Sunday is dropped\nSuspected area: Calendar grid\nPR: https:\/\/github.com\/o\/r\/pull\/2/);
    expect(f.description).not.toMatch(/Issue:/);
  });

  it('ticks the task off once the ticket is finished', () => {
    for (const status of ['fixed', 'closed', 'invalid']) expect(ticketTaskFields(ticket({ status })).state).toBe('done');
    expect(ticketTaskFields(ticket({ status: 'valid' }))).not.toHaveProperty('state');
  });

  it('keeps within the task limits', () => {
    const f = ticketTaskFields(ticket({ title: 'x'.repeat(200), description: 'y'.repeat(5000) }));
    expect(f.title.length).toBe(200);
    expect(f.description.length).toBe(2000);
  });
});

describe('syncTicketTask', () => {
  it('upserts one task per ticket on the admin’s Support Tickets list', async () => {
    supportList();
    ownerIs({ isAdmin: true, disabledAt: null });
    Task.findOneAndUpdate.mockResolvedValue({ _id: 'task1' });
    await syncTicketTask(ticket());
    const [filter, update, options] = Task.findOneAndUpdate.mock.calls[0];
    expect(filter).toEqual({ ticket: 't1' });
    expect(update.$setOnInsert).toEqual({ ticket: 't1', list: 'support', owner: 'admin' });
    expect(options).toMatchObject({ upsert: true });
  });

  it('does nothing without a list, or when its owner is no longer an admin', async () => {
    List.findOne.mockReturnValue({ select: () => Promise.resolve(null) });
    expect(await syncTicketTask(ticket())).toBeNull();
    supportList();
    ownerIs({ isAdmin: false });
    expect(await syncTicketTask(ticket())).toBeNull();
    expect(Task.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('never throws from a request handler', async () => {
    List.findOne.mockImplementation(() => { throw new Error('db down'); });
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(syncTicketTaskSafely(ticket())).resolves.toBeUndefined();
    expect(spy).toHaveBeenCalledWith(expect.stringMatching(/#12/));
    spy.mockRestore();
  });
});
