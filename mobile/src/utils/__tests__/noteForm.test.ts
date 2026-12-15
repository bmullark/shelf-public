import { canSaveNote, captureTaskRequest, closedNoteForm, noteCreateRequest, noteFormReducer, noteUpdateRequest, type List, type Note } from '@indy-kitty/shared';

const project = { _id: 'p', name: 'Kitchen', owner: 'me', members: ['me'] } as unknown as List;
const coachCopy = { ...project, assignment: { trainerClient: 'tc' } } as unknown as List;

describe('noteFormReducer', () => {
  it('opens a new note fixed to its list, private by default', () => {
    const state = noteFormReducer(closedNoteForm, { type: 'new', target: { list: project, task: 't1' } });
    expect(state).toMatchObject({ open: true, listFixed: true, visibility: 'private', target: { list: project, task: 't1' } });
  });

  it('from Home, lets the user pick the list, and shares with a coach by default', () => {
    let state = noteFormReducer(closedNoteForm, { type: 'new', target: {} });
    expect(state.listFixed).toBe(false);
    state = noteFormReducer(state, { type: 'pickList', list: coachCopy });
    expect(state.target.list).toBe(coachCopy);
    expect(state.visibility).toBe('shared');
  });

  it('loads a note for editing and resets on close', () => {
    const note = { _id: 'n', title: 'Rain', body: 'Coat', visibility: 'shared', task: null } as Note;
    const state = noteFormReducer(closedNoteForm, { type: 'edit', note, list: project });
    expect(state).toMatchObject({ editing: note, title: 'Rain', body: 'Coat', visibility: 'shared', listFixed: true });
    expect(noteFormReducer(state, { type: 'close' })).toEqual(closedNoteForm);
  });

  it('needs a title to save', () => {
    expect(canSaveNote({ ...closedNoteForm, title: '  ' })).toBe(false);
    expect(canSaveNote({ ...closedNoteForm, title: 'Rain' })).toBe(true);
  });

  it('builds the create and update requests, trimmed', () => {
    const fresh = { ...noteFormReducer(closedNoteForm, { type: 'new', target: { list: project, task: 't1' } }), title: ' Rain ', body: ' Coat ' };
    expect(noteCreateRequest(fresh)).toEqual({ title: 'Rain', body: 'Coat', visibility: 'private', list: 'p', task: 't1' });
    expect(noteCreateRequest({ ...closedNoteForm, title: 'Inbox' })).toEqual({ title: 'Inbox', body: '', visibility: 'private' });
    const note = { _id: 'n', title: 'Rain', body: '', visibility: 'private', task: null } as Note;
    const editing = noteFormReducer(closedNoteForm, { type: 'edit', note });
    expect(noteUpdateRequest({ ...editing, editing: note, visibility: 'shared' })).toEqual({ id: 'n', title: 'Rain', body: '', visibility: 'shared' });
  });

  it('Home "Add" starts on Task, then on whichever kind was picked last', () => {
    let state = noteFormReducer(closedNoteForm, { type: 'capture' });
    expect(state).toMatchObject({ open: true, capture: true, kind: 'task', listFixed: false });
    state = noteFormReducer(state, { type: 'kind', value: 'note' });
    state = noteFormReducer(state, { type: 'close' });
    expect(noteFormReducer(state, { type: 'capture' }).kind).toBe('note');
    const fromList = noteFormReducer(state, { type: 'new', target: { list: project } });
    expect(fromList).toMatchObject({ capture: false, kind: 'note' });
    expect(noteFormReducer(fromList, { type: 'capture' }).kind).toBe('note');
  });

  it('builds a task from the "Add" sheet on the chosen list', () => {
    const state = { ...closedNoteForm, kind: 'task' as const, title: ' Call plumber ', body: 'ignored', target: { list: project } };
    expect(captureTaskRequest(state)).toEqual({ title: 'Call plumber', list: 'p' });
  });

  it('a Focus time makes the quick task a Focus task, only when there is a Focus type', () => {
    let state = noteFormReducer({ ...closedNoteForm, kind: 'task', capture: true, title: 'Report' }, { type: 'focus', minutes: 25 });
    expect(captureTaskRequest(state, 'focus-type')).toEqual({ title: 'Report', type: 'focus-type', metadata: { targetMinutes: 25 } });
    expect(captureTaskRequest(state)).toEqual({ title: 'Report' });
    state = noteFormReducer(state, { type: 'focus', minutes: null });
    expect(captureTaskRequest(state, 'focus-type')).toEqual({ title: 'Report' });
  });
});
