import { useState } from 'react';
import type { List, CompletionBehavior } from '@indy-kitty/shared';
import { buttonClass, cx } from '../ui';
import { DescriptionField } from '../ListDescription';
import styles from './ListSettingsModal.module.css';

interface ListSettingsModalProps {
  list: List;
  isOpen: boolean;
  onClose: () => void;
  onSave: (changes: { settings: Partial<List['settings']>; description: string }) => Promise<void>;
  /** Opens archive / delete (left out for a default list). */
  onArchiveOrDelete?: () => void;
}

export const ListSettingsModal = ({ list, isOpen, onClose, onSave, onArchiveOrDelete }: ListSettingsModalProps) => {
  const [completionBehavior, setCompletionBehavior] = useState<CompletionBehavior>(
    list.settings.completionBehavior || 'keep_visible'
  );
  const [description, setDescription] = useState(list.description ?? '');
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave({ settings: { completionBehavior }, description: description.trim() });
      onClose();
    } catch (err) {
      console.error('Failed to save settings:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const getBehaviorDescription = (behavior: CompletionBehavior): string => {
    switch (behavior) {
      case 'remove_daily':
        return 'Completed items will stay visible with strikethrough for the rest of the day, then be removed the next day.';
      case 'keep_visible':
        return 'Completed items will remain visible with strikethrough until manually removed. Useful for reference lists.';
      case 'reset':
        return 'Items will reset to uncompleted status when you reopen the list. The list structure stays the same, but all items become unchecked.';
    }
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2>List Settings</h2>
          <button className={styles.closeButton} onClick={onClose}>
            &times;
          </button>
        </div>

        <div className={styles.content}>
          <div className={styles.section}>
            <DescriptionField value={description} onChange={setDescription} />
          </div>
          <div className={styles.section}>
            <h3>Completion Behavior</h3>
            <p className={styles.sectionDescription}>
              Choose how completed items should be handled in this list.
            </p>

            <div className={styles.optionsList}>
              <label className={styles.option}>
                <input
                  type="radio"
                  name="completionBehavior"
                  value="keep_visible"
                  checked={completionBehavior === 'keep_visible'}
                  onChange={(e) => setCompletionBehavior(e.target.value as CompletionBehavior)}
                />
                <div className={styles.optionContent}>
                  <div className={styles.optionTitle}>Keep Visible (Default)</div>
                  <div className={styles.optionDescription}>
                    {getBehaviorDescription('keep_visible')}
                  </div>
                </div>
              </label>

              <label className={styles.option}>
                <input
                  type="radio"
                  name="completionBehavior"
                  value="remove_daily"
                  checked={completionBehavior === 'remove_daily'}
                  onChange={(e) => setCompletionBehavior(e.target.value as CompletionBehavior)}
                />
                <div className={styles.optionContent}>
                  <div className={styles.optionTitle}>Remove Daily</div>
                  <div className={styles.optionDescription}>
                    {getBehaviorDescription('remove_daily')}
                  </div>
                </div>
              </label>

              <label className={styles.option}>
                <input
                  type="radio"
                  name="completionBehavior"
                  value="reset"
                  checked={completionBehavior === 'reset'}
                  onChange={(e) => setCompletionBehavior(e.target.value as CompletionBehavior)}
                />
                <div className={styles.optionContent}>
                  <div className={styles.optionTitle}>Reset on Reopen</div>
                  <div className={styles.optionDescription}>
                    {getBehaviorDescription('reset')}
                  </div>
                </div>
              </label>
            </div>
          </div>
          {onArchiveOrDelete && (
            <div className={styles.section}>
              <h3>Archive or delete</h3>
              <p className={styles.sectionDescription}>
                Archiving hides the list; find it again in Archive. Deleting removes it and its items for everyone.
              </p>
              <button type="button" className={buttonClass({ variant: 'secondary' })} onClick={onArchiveOrDelete}>
                Archive or delete…
              </button>
            </div>
          )}
        </div>

        <div className={styles.footer}>
          <button className={cx(buttonClass({ variant: 'secondary' }), styles.cancelButton)} onClick={onClose}>
            Cancel
          </button>
          <button
            className={cx(buttonClass({ variant: 'primary' }), styles.saveButton)}
            onClick={handleSave}
            disabled={isSaving}
          >
            {isSaving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>
    </div>
  );
};
