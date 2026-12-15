import { useEffect, useMemo } from 'react';
import {
  canSaveNote,
  defaultNoteList,
  groupListsByCategory,
  noteVisibilityApplies,
  sharedNoteAudience,
  useGetListsQuery,
  type CaptureKind,
  type NoteVisibility,
} from '@indy-kitty/shared';
import { Button, ChipGroup, Field, Input, Modal, Select, TextArea } from '../ui';
import { useNoteForm } from './NoteFormContext';
import styles from './Notes.module.css';

/** Which list it goes on, under category headings; starts on the To Do list. */
const NoteListField = () => {
  const { form, dispatch } = useNoteForm();
  const { data } = useGetListsQuery();
  const lists = useMemo(() => data?.lists ?? [], [data]);
  const groups = useMemo(() => groupListsByCategory(lists), [lists]);
  const chosen = form.target.list;

  useEffect(() => {
    const fallback = defaultNoteList(lists);
    if (!chosen && fallback) dispatch({ type: 'pickList', list: fallback });
  }, [chosen, lists, dispatch]);

  return (
    <Select
      aria-label="List"
      value={chosen?._id ?? ''}
      onChange={(e) => {
        const list = lists.find((l) => l._id === e.target.value);
        if (list) dispatch({ type: 'pickList', list });
      }}
    >
      {groups.map((g) => (
        <optgroup key={g.type} label={g.label}>
          {g.lists.map((l) => (
            <option key={l._id} value={l._id}>{l.name}</option>
          ))}
        </optgroup>
      ))}
    </Select>
  );
};

/** A note's title, body, list (only when opened from Home) and who sees it (only on a shared list). From Home's "Add",
 *  a Task | Note toggle on top; a task is just a title and a list, with a way to the full form. */
export const NoteFormModal = () => {
  const { form, dispatch, save, saving, moreTaskOptions } = useNoteForm();
  const close = () => dispatch({ type: 'close' });
  const isTask = form.capture && form.kind === 'task';

  return (
    <Modal
      open={form.open}
      onClose={close}
      title={form.editing ? 'Edit note' : form.capture ? 'Quick add' : 'New note'}
      size="sm"
      footer={
        <>
          {isTask && moreTaskOptions ? (
            <Button variant="secondary" onClick={moreTaskOptions}>More</Button>
          ) : (
            <Button variant="secondary" onClick={close}>Cancel</Button>
          )}
          <Button onClick={save} loading={saving} disabled={!canSaveNote(form)}>{form.capture ? 'Add to list' : 'Save'}</Button>
        </>
      }
    >
      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault();
          if (canSaveNote(form)) save();
        }}
      >
        {form.capture && (
          <ChipGroup<CaptureKind>
            label="What to add"
            options={[
              { value: 'task', label: 'Task' },
              { value: 'note', label: 'Note' },
            ]}
            value={form.kind}
            onChange={(value) => dispatch({ type: 'kind', value })}
          />
        )}
        <Field label={isTask ? 'What needs doing?' : 'Title'}>
          {(control) => (
            <Input
              {...control}
              value={form.title}
              onChange={(e) => dispatch({ type: 'title', value: e.target.value })}
              maxLength={120}
              autoFocus={!form.editing}
            />
          )}
        </Field>
        {!isTask && (
          <Field label="Note">
            {(control) => (
              <TextArea
                {...control}
                rows={6}
                value={form.body}
                onChange={(e) => dispatch({ type: 'body', value: e.target.value })}
                maxLength={5000}
              />
            )}
          </Field>
        )}
        {!form.listFixed && <NoteListField />}
        {!isTask && noteVisibilityApplies(form.target.list) && (
          <ChipGroup<NoteVisibility>
            label="Who can see this note"
            options={[
              { value: 'private', label: 'Only me' },
              { value: 'shared', label: sharedNoteAudience(form.target.list) },
            ]}
            value={form.visibility}
            onChange={(value) => dispatch({ type: 'visibility', value })}
          />
        )}
      </form>
    </Modal>
  );
};
