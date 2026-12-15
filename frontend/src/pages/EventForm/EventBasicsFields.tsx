import type { EventKind } from '@indy-kitty/shared';
import { BelongsToSelect } from '../../components/Events/BelongsToSelect';
import { DescriptionField } from '../../components/ListDescription';
import { useEventForm } from './EventFormContext';
import styles from './EventForm.module.css';

const PLACEHOLDERS: Record<EventKind, string> = {
  once: 'Declan’s dinner, Moving day, Trip to Cork…',
  recurring: 'Piano lesson, Physio, Deep work…',
  deadline: 'Tax return, Thesis hand-in, Visa application…',
};

/** Name, the list it belongs to, then a description (one-off, deadline: shown on its page) or location and notes (recurring). */
export const EventBasicsFields = () => {
  const { kind, title, description, location, listId, lists, patch } = useEventForm();
  const once = kind === 'once';
  const recurring = kind === 'recurring';

  return (
    <fieldset className={styles.fieldset}>
      <label className={styles.field}>
        Name
        <input
          className={styles.input}
          placeholder={PLACEHOLDERS[kind]}
          value={title}
          onChange={(e) => patch({ title: e.target.value })}
        />
      </label>

      <BelongsToSelect
        value={listId}
        onChange={(id) => patch({ listId: id })}
        lists={lists}
        hint={recurring ? 'A hobby, project or list. Prep tasks you link to this event are filed there too.' : `The ${once ? 'event' : 'deadline'} shows on that list’s page.`}
      />

      {!recurring && <DescriptionField value={description} onChange={(v) => patch({ description: v })} />}

      {recurring && (
        <>
          <label className={styles.field}>
            Location
            <input className={styles.input} placeholder="Optional" value={location} onChange={(e) => patch({ location: e.target.value })} />
          </label>

          <label className={styles.field}>
            Notes
            <textarea className={styles.textarea} rows={3} placeholder="Optional" value={description} onChange={(e) => patch({ description: e.target.value })} />
          </label>
        </>
      )}
    </fieldset>
  );
};
