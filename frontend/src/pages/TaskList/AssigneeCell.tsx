import { useEffect, useLayoutEffect, useState, type CSSProperties } from 'react';
import { assigneeOptions, taskAssigneeIds, useGetContactsQuery, useUpdateTaskMutation, type Task } from '@indy-kitty/shared';
import { useAppSelector } from '../../app/hooks';
import { usePopover } from '../../components/Shell/usePopover';
import { Checkbox, Input } from '../../components/ui';
import styles from './TaskTable.module.css';

const PANEL_WIDTH = 240;
const SEARCH_FROM = 8;

/**
 * The table scrolls sideways, which would clip a panel inside it, so the panel is placed in the
 * viewport under (or, near the bottom, over) its trigger.
 */
function panelPosition(trigger: HTMLElement | null): CSSProperties {
  if (!trigger) return {};
  const r = trigger.getBoundingClientRect();
  const left = Math.max(16, Math.min(r.left, window.innerWidth - PANEL_WIDTH - 16));
  return r.bottom > window.innerHeight * 0.6
    ? { left, bottom: window.innerHeight - r.top + 4 }
    : { left, top: r.bottom + 4 };
}

/** Who's on the task, changed in place: each tick saves straight away; the last person can't be removed. */
export const AssigneeCell = ({ task }: { task: Task }) => {
  const me = useAppSelector((s) => s.auth.user);
  const { open, close, rootRef, triggerProps, panelId } = usePopover();
  const { data: contacts } = useGetContactsQuery(undefined, { skip: !open });
  const [updateTask] = useUpdateTaskMutation();
  const [pending, setPending] = useState<string[] | null>(null);
  const [query, setQuery] = useState('');
  const [position, setPosition] = useState<CSSProperties>({});

  const saved = taskAssigneeIds(task);
  const savedKey = saved.join(',');
  useEffect(() => setPending(null), [savedKey]);
  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);
  useLayoutEffect(() => {
    if (open) setPosition(panelPosition(triggerProps.ref.current));
  }, [open, triggerProps.ref]);
  useEffect(() => {
    if (!open) return undefined;
    const onScroll = (e: Event) => {
      if (!rootRef.current?.contains(e.target as Node)) close();
    };
    window.addEventListener('scroll', onScroll, true);
    return () => window.removeEventListener('scroll', onScroll, true);
  }, [open, close, rootRef]);

  const ids = pending ?? saved;
  const options = assigneeOptions(task, me, contacts?.contacts ?? []);
  const names = options.filter((p) => ids.includes(p._id)).map((p) => (p._id === me?._id ? 'Me' : p.name));
  const q = query.trim().toLowerCase();
  const shown = q ? options.filter((p) => p.name.toLowerCase().includes(q)) : options;

  const toggle = (id: string) => {
    const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
    setPending(next);
    updateTask({ id: task._id, data: { assignees: next } })
      .unwrap()
      .catch(() => setPending(null));
  };

  const label = names.length ? names.join(', ') : 'No one';

  return (
    <div ref={rootRef} className={styles.assignee}>
      <button type="button" className={styles.assigneeTrigger} aria-label={`Assignees of ${task.title}: ${label}`} {...triggerProps}>
        {names.length ? names.join(', ') : '—'}
      </button>
      {open && (
        <fieldset id={panelId} className={styles.assigneePanel} style={position}>
          <legend className={styles.assigneeLegend}>Who’s on {task.title}?</legend>
          {options.length > SEARCH_FROM && (
            <Input aria-label="Find a person" placeholder="Find a person" value={query} onChange={(e) => setQuery(e.target.value)} autoFocus />
          )}
          <div className={styles.assigneeOptions}>
            {shown.map((p) => {
              const checked = ids.includes(p._id);
              return (
                <Checkbox
                  key={p._id}
                  label={p._id === me?._id ? `Me (${p.name})` : p.name}
                  checked={checked}
                  disabled={checked && ids.length === 1}
                  onChange={() => toggle(p._id)}
                />
              );
            })}
            {!shown.length && <p className={styles.assigneeEmpty}>No one matches “{query}”.</p>}
          </div>
        </fieldset>
      )}
    </div>
  );
};
