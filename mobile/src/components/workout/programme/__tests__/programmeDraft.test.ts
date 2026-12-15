import type { List, Task } from '@indy-kitty/shared';
import { initialDraft, orderedSessions, programmeDraftReducer, programmeSaveOps } from '../programmeDraft';

const list = { _id: 'p', name: 'Strength', description: '' } as List;
const session = (id: string, sortOrder = 0) => ({ _id: id, title: id.toUpperCase(), sortOrder }) as Task;
const sessions = [session('a'), session('b'), session('c')];

describe('programme draft', () => {
  it('saves nothing when nothing changed, even if every session is at sort order 0', () => {
    const ops = programmeSaveOps(list, sessions, initialDraft(list, sessions));
    expect(ops).toEqual({ listPatch: null, sortOrders: [], archiveIds: [] });
  });

  it('renames, describes, and renumbers after a move', () => {
    let draft = initialDraft(list, sessions);
    draft = programmeDraftReducer(draft, { type: 'setName', value: ' My strength ' });
    draft = programmeDraftReducer(draft, { type: 'setDescription', value: 'No barbell at home' });
    draft = programmeDraftReducer(draft, { type: 'move', id: 'c', by: -1, visible: ['a', 'b', 'c'] });
    expect(orderedSessions(draft, sessions).map((s) => s._id)).toEqual(['a', 'c', 'b']);
    expect(programmeSaveOps(list, sessions, draft)).toEqual({
      listPatch: { name: 'My strength', description: 'No barbell at home' },
      sortOrders: [
        { id: 'c', sortOrder: 1 },
        { id: 'b', sortOrder: 2 },
      ],
      archiveIds: [],
    });
  });

  it('removes on save only, and can be undone before then', () => {
    let draft = programmeDraftReducer(initialDraft(list, sessions), { type: 'remove', id: 'b' });
    expect(programmeSaveOps(list, sessions, draft).archiveIds).toEqual(['b']);
    expect(programmeSaveOps(list, sessions, draft).sortOrders).toEqual([]);
    draft = programmeDraftReducer(draft, { type: 'undoRemove', id: 'b' });
    expect(programmeSaveOps(list, sessions, draft).archiveIds).toEqual([]);
  });

  it('puts sessions added while editing at the end, and lets them move', () => {
    const draft = initialDraft(list, sessions);
    const withNew = [...sessions, session('d', 3)];
    expect(orderedSessions(draft, withNew).map((s) => s._id)).toEqual(['a', 'b', 'c', 'd']);
    const moved = programmeDraftReducer(draft, { type: 'move', id: 'd', by: -1, visible: ['a', 'b', 'c', 'd'] });
    expect(orderedSessions(moved, withNew).map((s) => s._id)).toEqual(['a', 'b', 'd', 'c']);
  });

  it('ignores moves past either end', () => {
    const draft = initialDraft(list, sessions);
    expect(programmeDraftReducer(draft, { type: 'move', id: 'a', by: -1, visible: ['a', 'b', 'c'] })).toBe(draft);
  });
});
