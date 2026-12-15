import { useNavigate } from 'react-router-dom';
import type { EventKind } from '@indy-kitty/shared';
import { EventFormProvider, useEventForm } from './EventFormContext';
import { EventBasicsFields } from './EventBasicsFields';
import { EventScheduleFields } from './EventScheduleFields';
import { EditScopeChoice } from './EditScopeChoice';
import { EventKindChoice } from './EventKindChoice';
import { EventTimesFields } from '../../components/Events/EventTimesFields';
import { DeadlineFields } from '../../components/Events/DeadlineFields';
import { buttonClass, cx, BackLink } from '../../components/ui';
import styles from './EventForm.module.css';

const SUBTITLES: Record<EventKind, string> = {
  once: 'A dinner, a trip, a match: one date, with people and lists.',
  recurring: 'A lesson, appointment or focus block that repeats.',
  deadline: 'A hand-in, a bill, a booking: something due by a date.',
};

const EventFormBody = () => {
  const navigate = useNavigate();
  const { kind, once, due, patch, isEdit, isSaving, error, submit, occurrence, askingScope } = useEventForm();

  return (
    <form
      className={styles.container}
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <BackLink fallback="/calendar" fallbackLabel="Calendar" className={styles.backLink} />
      <div>
        <h1 className={styles.heading}>{isEdit ? 'Edit event' : 'New event'}</h1>
        <p className={styles.subtitle}>
          {occurrence
            ? `From ${new Date(`${occurrence.date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}. Change the time for just this one or all.`
            : SUBTITLES[kind]}
        </p>
      </div>
      <EventKindChoice />
      <EventBasicsFields />
      {kind === 'once' && (
        <fieldset className={styles.fieldset}>
          <EventTimesFields value={once} onChange={(p) => patch({ once: { ...once, ...p } })} />
        </fieldset>
      )}
      {kind === 'deadline' && (
        <fieldset className={styles.fieldset}>
          <DeadlineFields value={due} onChange={(p) => patch({ due: { ...due, ...p } })} label="Date" hint="Counts down on Today and shows in the calendar." />
        </fieldset>
      )}
      {kind === 'recurring' && <EventScheduleFields />}
      {error && <p className={styles.error}>{error}</p>}
      <EditScopeChoice />
      <div className={styles.actions} hidden={askingScope}>
        <button type="button" className={cx(buttonClass({ variant: 'secondary' }), styles.secondary)} onClick={() => navigate(-1)}>Cancel</button>
        <button type="submit" className={cx(buttonClass({ variant: 'primary' }), styles.primary)} disabled={isSaving}>
          {isSaving ? 'Saving…' : isEdit ? 'Save changes' : kind === 'deadline' ? 'Create deadline' : 'Create event'}
        </button>
      </div>
    </form>
  );
};

/** Create a one-off event, recurring event or deadline (/events/new?date=&listId=&recurring=), or edit a
 *  recurring one (/events/:id/edit). Opened from Home, a calendar day or a list's page. */
export const EventForm = () => (
  <EventFormProvider>
    <EventFormBody />
  </EventFormProvider>
);
