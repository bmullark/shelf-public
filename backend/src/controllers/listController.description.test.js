jest.mock('../models/List', () => ({ create: jest.fn(), findById: jest.fn() }));
jest.mock('../models/User', () => ({ updateMany: jest.fn() }));
jest.mock('../models/Group', () => ({ findById: jest.fn() }));

const List = require('../models/List');
const { countedItems, createList, updateList } = require('./listController');

const res = () => ({ status: jest.fn().mockReturnThis(), json: jest.fn() });

beforeEach(() => {
  jest.clearAllMocks();
  List.create.mockImplementation(async (doc) => ({ _id: 'new', ...doc }));
});

describe('list description', () => {
  it('is saved on create, empty when not given', async () => {
    await createList({ body: { name: 'Groceries', description: 'Weekly shop' }, user: { _id: 'me' } }, res(), jest.fn());
    expect(List.create).toHaveBeenCalledWith(expect.objectContaining({ description: 'Weekly shop' }));
    await createList({ body: { name: 'Gym' }, user: { _id: 'me' } }, res(), jest.fn());
    expect(List.create).toHaveBeenLastCalledWith(expect.objectContaining({ description: '' }));
  });

  it('is changed or cleared on update, and left alone when not sent', async () => {
    const list = { name: 'Gym', description: 'Old', isAdmin: () => true, save: jest.fn(), deadline: null, endsAt: null };
    List.findById.mockResolvedValue(list);
    const next = jest.fn();
    await updateList({ params: { id: 'l' }, body: { name: 'Gym' }, user: { _id: 'me' } }, res(), next);
    expect(list.description).toBe('Old');
    await updateList({ params: { id: 'l' }, body: { description: null }, user: { _id: 'me' } }, res(), next);
    expect(list.description).toBe('');
  });

  it('lets a client rename and describe their copy of a coach’s programme, nothing else', async () => {
    const list = {
      type: 'workout',
      name: 'Strength',
      description: '',
      owner: 'coach',
      admins: ['coach'],
      members: ['coach', 'client'],
      assignment: { trainerClient: 'tc1' },
      isAdmin: () => false,
      save: jest.fn(),
      deadline: null,
      endsAt: null,
    };
    List.findById.mockResolvedValue(list);
    const ok = res();
    await updateList({ params: { id: 'l' }, body: { name: 'My strength', description: 'No barbell' }, user: { _id: 'client' } }, ok, jest.fn());
    expect(list.name).toBe('My strength');
    expect(list.description).toBe('No barbell');

    const refused = res();
    await updateList({ params: { id: 'l' }, body: { settings: { x: 1 } }, user: { _id: 'client' } }, refused, jest.fn());
    expect(refused.status).toHaveBeenCalledWith(403);

    list.assignment.clientCanEdit = false;
    const locked = res();
    await updateList({ params: { id: 'l' }, body: { name: 'Mine' }, user: { _id: 'client' } }, locked, jest.fn());
    expect(locked.status).toHaveBeenCalledWith(403);
  });
});

describe('list counts', () => {
  it('count a workout list’s sessions, not their exercises', () => {
    expect(countedItems({ _id: 'w', type: 'workout' })).toMatchObject({ list: 'w', parent: null });
    expect(countedItems({ _id: 's', type: 'shopping' })).not.toHaveProperty('parent');
  });
});
