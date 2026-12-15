import { Plus, X } from 'lucide-react';
import { useProgrammeBuilder } from './ProgrammeBuilderProvider';
import styles from './Builder.module.css';
import { confirmDialog } from '../../ui';

export const SessionTabs = () => {
  const { state, dispatch } = useProgrammeBuilder();
  const canRemove = state.sessions.length > 1;

  return (
    <div className={styles.tabs} role="tablist" aria-label="Sessions">
      {state.sessions.map((s) => {
        const active = s.key === state.activeKey;
        const count = s.sections.reduce((n, sec) => n + sec.exercises.length, 0);
        return (
          <div key={s.key} className={`${styles.tab} ${active ? styles.tabActive : ''}`}>
            <button
              type="button"
              role="tab"
              aria-selected={active}
              className={styles.tabButton}
              onClick={() => dispatch({ type: 'setActive', key: s.key })}
            >
              {s.title || 'Untitled'} <span className={styles.tabCount}>{count}</span>
            </button>
            {active && canRemove && (
              <button
                type="button"
                className={styles.iconButton}
                aria-label={`Remove ${s.title}`}
                onClick={async () => {
                  if (await confirmDialog({ title: `Remove “${s.title}” from this programme?`, confirmLabel: 'Remove', destructive: true })) {
                    dispatch({ type: 'removeSession', key: s.key });
                  }
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>
        );
      })}
      <button type="button" className={styles.addTab} onClick={() => dispatch({ type: 'addSession' })}>
        <Plus size={14} /> Add session
      </button>
    </div>
  );
};
