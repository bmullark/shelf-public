import { CalendarDays, Pencil, Plus } from 'lucide-react';
import { eventWhenLabel } from '@indy-kitty/shared';
import { Button, PageHeader, BackLink } from '../ui';
import { useEventOverview } from './EventOverviewContext';
import { EventPeopleAvatars } from './EventPeopleAvatars';
import { ListDescription } from '../ListDescription';
import styles from './EventOverview.module.css';

/** Event name, when it is, who's on it (or its group), its description, and the edit (admins) / add actions. */
export const EventOverviewHeader = () => {
  const { event, isAdmin, open } = useEventOverview();
  return (
    <>
      <BackLink fallback="/lists" fallbackLabel="Lists" className={styles.back} />
      <PageHeader
        eyebrow="Event"
        title={event.name}
        subtitle={
          <span className={styles.subtitle}>
            <span className={styles.when}>
              <CalendarDays size={16} aria-hidden /> {eventWhenLabel(event) ?? 'No date yet'}
            </span>
            <EventPeopleAvatars />
            <ListDescription description={event.description} />
          </span>
        }
        actions={
          <>
            {isAdmin && (
              <Button variant="secondary" icon={<Pencil size={16} />} onClick={() => open({ kind: 'edit' })}>
                Edit
              </Button>
            )}
            <Button icon={<Plus size={16} />} onClick={() => open({ kind: 'add' })}>
              Add
            </Button>
          </>
        }
      />
    </>
  );
};
