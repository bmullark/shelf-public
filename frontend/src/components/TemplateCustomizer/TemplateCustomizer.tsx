import { useState, useEffect } from 'react';
import type { ItemTemplate, ItemTemplateMetadata } from '@indy-kitty/shared';
import { buttonClass, cx } from '../ui';
import styles from './TemplateCustomizer.module.css';

interface TemplateCustomizerProps {
  template: ItemTemplate;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (customMetadata: ItemTemplateMetadata, title?: string) => void;
}

export const TemplateCustomizer = ({ template, isOpen, onClose, onConfirm }: TemplateCustomizerProps) => {
  const [customTitle, setCustomTitle] = useState(template.title);
  const [metadata, setMetadata] = useState<ItemTemplateMetadata>(template.defaultMetadata || {});

  useEffect(() => {
    setCustomTitle(template.title);
    setMetadata(template.defaultMetadata || {});
  }, [template]);

  const handleConfirm = () => {
    onConfirm(metadata, customTitle !== template.title ? customTitle : undefined);
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2 className={styles.title}>Customize: {template.title}</h2>
          <button className={styles.closeButton} onClick={onClose}>
            ×
          </button>
        </div>

        <div className={styles.content}>
          <div className={styles.formGroup}>
            <label htmlFor="customTitle">Title (optional custom name)</label>
            <input
              id="customTitle"
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              className={styles.input}
              placeholder={template.title}
            />
          </div>

          {/* Exercise-specific fields */}
          {template.category === 'exercise' && (
            <>
              {metadata.sets !== undefined && (
                <div className={styles.formGroup}>
                  <label htmlFor="sets">Sets</label>
                  <input
                    id="sets"
                    type="number"
                    min="1"
                    value={metadata.sets || ''}
                    onChange={(e) => setMetadata({ ...metadata, sets: parseInt(e.target.value) || 0 })}
                    className={styles.input}
                  />
                </div>
              )}

              {metadata.reps !== undefined && (
                <div className={styles.formGroup}>
                  <label htmlFor="reps">Reps per Set</label>
                  <input
                    id="reps"
                    type="number"
                    min="1"
                    value={metadata.reps || ''}
                    onChange={(e) => setMetadata({ ...metadata, reps: parseInt(e.target.value) || 0 })}
                    className={styles.input}
                  />
                </div>
              )}

              {metadata.duration !== undefined && (
                <div className={styles.formGroup}>
                  <label htmlFor="duration">Duration (seconds)</label>
                  <input
                    id="duration"
                    type="number"
                    min="1"
                    value={metadata.duration || ''}
                    onChange={(e) => setMetadata({ ...metadata, duration: parseInt(e.target.value) || 0 })}
                    className={styles.input}
                  />
                </div>
              )}

              <div className={styles.formGroup}>
                <label htmlFor="weight">Weight (lbs) - optional</label>
                <input
                  id="weight"
                  type="number"
                  min="0"
                  step="5"
                  value={metadata.weight || ''}
                  onChange={(e) => setMetadata({ ...metadata, weight: parseInt(e.target.value) || undefined })}
                  className={styles.input}
                  placeholder="Leave blank to set during workout"
                />
              </div>

              {metadata.restTime !== undefined && (
                <div className={styles.formGroup}>
                  <label htmlFor="restTime">Rest Time (seconds)</label>
                  <input
                    id="restTime"
                    type="number"
                    min="0"
                    step="15"
                    value={metadata.restTime || ''}
                    onChange={(e) => setMetadata({ ...metadata, restTime: parseInt(e.target.value) || 0 })}
                    className={styles.input}
                  />
                </div>
              )}

              {metadata.equipment !== undefined && (
                <div className={styles.formGroup}>
                  <label htmlFor="equipment">Equipment</label>
                  <input
                    id="equipment"
                    type="text"
                    value={metadata.equipment || ''}
                    onChange={(e) => setMetadata({ ...metadata, equipment: e.target.value })}
                    className={styles.input}
                  />
                </div>
              )}
            </>
          )}

          {/* Chore-specific fields */}
          {template.category === 'chore' && (
            <>
              {metadata.estimatedDuration !== undefined && (
                <div className={styles.formGroup}>
                  <label htmlFor="estimatedDuration">Estimated Duration (minutes)</label>
                  <input
                    id="estimatedDuration"
                    type="number"
                    min="1"
                    value={metadata.estimatedDuration || ''}
                    onChange={(e) => setMetadata({ ...metadata, estimatedDuration: parseInt(e.target.value) || 0 })}
                    className={styles.input}
                  />
                </div>
              )}

              {metadata.frequency !== undefined && (
                <div className={styles.formGroup}>
                  <label htmlFor="frequency">Frequency</label>
                  <select
                    id="frequency"
                    value={metadata.frequency || ''}
                    onChange={(e) => setMetadata({ ...metadata, frequency: e.target.value })}
                    className={styles.select}
                  >
                    <option value="">Select frequency</option>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="bi-weekly">Bi-weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
              )}
            </>
          )}

          {/* Shopping item-specific fields */}
          {template.category === 'shopping-item' && (
            <>
              {metadata.defaultQuantity !== undefined && (
                <div className={styles.formGroup}>
                  <label htmlFor="defaultQuantity">Quantity</label>
                  <input
                    id="defaultQuantity"
                    type="number"
                    min="1"
                    value={metadata.defaultQuantity || ''}
                    onChange={(e) => setMetadata({ ...metadata, defaultQuantity: parseInt(e.target.value) || 0 })}
                    className={styles.input}
                  />
                </div>
              )}

              {metadata.unit !== undefined && (
                <div className={styles.formGroup}>
                  <label htmlFor="unit">Unit</label>
                  <input
                    id="unit"
                    type="text"
                    value={metadata.unit || ''}
                    onChange={(e) => setMetadata({ ...metadata, unit: e.target.value })}
                    className={styles.input}
                    placeholder="e.g., lb, oz, gallon"
                  />
                </div>
              )}
            </>
          )}
        </div>

        <div className={styles.footer}>
          <button className={cx(buttonClass({ variant: 'secondary' }), styles.secondaryButton)} onClick={onClose}>
            Cancel
          </button>
          <button className={cx(buttonClass({ variant: 'primary' }), styles.primaryButton)} onClick={handleConfirm}>
            Add to List
          </button>
        </div>
      </div>
    </div>
  );
};
