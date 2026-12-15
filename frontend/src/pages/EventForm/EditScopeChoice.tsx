import { useEventForm } from './EventFormContext';
import { buttonClass, cx } from '../../components/ui';
import styles from './EventForm.module.css';

/** "Change which events?" shown after saving a new time from one occurrence. */
export const EditScopeChoice = () => {
  const { askingScope, chooseScope, title, isSaving } = useEventForm();
  if (!askingScope) return null;
  return (
    <div className={styles.scopeChoice} role="group" aria-label="Change which events?">
      <p className={styles.scopeText}>New time for &ldquo;{title}&rdquo;. Change which events?</p>
      <div className={styles.actions}>
        <button type="button" className={cx(buttonClass({ variant: 'secondary' }), styles.secondary)} onClick={() => chooseScope(null)}>Cancel</button>
        <button type="button" className={cx(buttonClass({ variant: 'secondary' }), styles.secondary)} disabled={isSaving} onClick={() => chooseScope('all')}>All events</button>
        <button type="button" className={cx(buttonClass({ variant: 'primary' }), styles.primary)} disabled={isSaving} onClick={() => chooseScope('this')}>This event</button>
      </div>
    </div>
  );
};
