import { buttonClass, cx } from '../../components/ui';
import styles from './CreateTaskWizard.module.css';

interface BasicInfoStepProps {
  title: string;
  description: string;
  titlePlaceholder?: string;
  descriptionPlaceholder?: string;
  onTitleChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onNext: () => void;
  onQuickSave: () => void;
  isLoading: boolean;
}

export const BasicInfoStep = ({
  title,
  description,
  titlePlaceholder = 'Enter task title',
  descriptionPlaceholder = 'Add more details about this task',
  onTitleChange,
  onDescriptionChange,
  onNext,
  onQuickSave,
  isLoading,
}: BasicInfoStepProps) => {
  const handleNext = () => {
    if (title.trim()) {
      onNext();
    }
  };

  return (
    <div className={styles.stepContent}>
      <div className={styles.formGroup}>
        <label htmlFor="title">Title *</label>
        <input
          id="title"
          type="text"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder={titlePlaceholder}
          className={styles.input}
          autoFocus
        />
      </div>

      <div className={styles.formGroup}>
        <label htmlFor="description">Description</label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          placeholder={descriptionPlaceholder}
          rows={4}
          className={styles.textarea}
        />
      </div>

      <div className={styles.footer}>
        <button
          className={cx(buttonClass({ variant: 'primary' }), styles.primaryButton)}
          onClick={onQuickSave}
          disabled={!title.trim() || isLoading}
        >
          Quick Task
        </button>
        <button
          className={cx(buttonClass({ variant: 'secondary' }), styles.secondaryButton)}
          onClick={handleNext}
          disabled={!title.trim()}
        >
          More Details...
        </button>
      </div>
    </div>
  );
};
