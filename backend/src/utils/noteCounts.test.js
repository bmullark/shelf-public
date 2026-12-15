jest.mock('../models/Note', () => ({ find: jest.fn() }));

const Note = require('../models/Note');
const { noteCountsByTask } = require('./noteCounts');

describe('noteCountsByTask', () => {
  it('counts readable item notes per task', async () => {
    const select = jest.fn().mockResolvedValue([{ task: 't1' }, { task: 't2' }, { task: 't1' }]);
    Note.find.mockReturnValue({ select });

    await expect(noteCountsByTask('l1', 'me')).resolves.toEqual({ t1: 2, t2: 1 });
    expect(Note.find).toHaveBeenCalledWith({
      list: 'l1',
      task: { $ne: null },
      $or: [{ visibility: 'shared' }, { author: 'me' }],
    });
  });
});
