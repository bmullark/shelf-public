import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  useGetListQuery,
  summariseGuests,
  filterGuests,
  sortGuests,
  partyNotes,
  type GuestFilter,
} from '@indy-kitty/shared';
import { GuestCounters } from './GuestCounters';
import { GuestFilterChips } from './GuestFilterChips';
import { GuestRow } from './GuestRow';
import styles from './GuestList.module.css';

interface GuestListPanelProps {
  listId: string;
  /** Start expanded (the guest list's own page). */
  defaultOpen?: boolean;
  /** Link to the guest list's page, where the form connection is managed. */
  showManageLink?: boolean;
}

/** An event's guest list: reply totals, expandable to every guest. */
export const GuestListPanel = ({ listId, defaultOpen = false, showManageLink = true }: GuestListPanelProps) => {
  const bodyId = useId();
  const { data, isLoading, error } = useGetListQuery(listId);
  const [open, setOpen] = useState(defaultOpen);
  const [filter, setFilter] = useState<GuestFilter>('all');

  const guests = useMemo(() => sortGuests((data?.tasks ?? []).filter((t) => !t.eventSchedule)), [data]);
  const summary = useMemo(() => summariseGuests(guests), [guests]);
  const notes = useMemo(() => partyNotes(guests), [guests]);
  const shown = filterGuests(guests, filter);

  if (isLoading) return <section className={styles.panel}>Loading guest list…</section>;
  if (error || !data) return <section className={styles.panel}>Couldn’t load the guest list.</section>;

  return (
    <section className={styles.panel} aria-label={data.list.name}>
      <button
        type="button"
        className={styles.header}
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((o) => !o)}
      >
        <span className={styles.titleRow}>
          <span className={styles.title}>Guest list</span>
          <span className={styles.toggle}>{open ? 'Hide guests' : 'Show guests'}</span>
        </span>
      </button>
      <GuestCounters summary={summary} />

      {open && (
        <div id={bodyId} className={styles.body}>
          <GuestFilterChips summary={summary} value={filter} onChange={setFilter} />
          {shown.length === 0 ? (
            <p className={styles.empty}>
              {guests.length === 0 ? 'No guests yet. Connect your RSVP form to fill this in.' : 'Nobody here.'}
            </p>
          ) : (
            <ul className={styles.rows}>
              {shown.map((g) => (
                <GuestRow key={g._id} guest={g} />
              ))}
            </ul>
          )}

          {filter === 'all' && notes.length > 0 && (
            <div className={styles.notes}>
              <h3 className={styles.notesTitle}>Messages</h3>
              {notes.map(({ party, note }) => (
                <blockquote key={party} className={styles.note}>
                  <p>{note}</p>
                  {party && <cite>{party}</cite>}
                </blockquote>
              ))}
            </div>
          )}

          {showManageLink && (
            <Link to={`/lists/${listId}`} className={styles.manage}>
              Manage guest list and RSVP form →
            </Link>
          )}
        </div>
      )}
    </section>
  );
};
