import { useState, useEffect } from 'react';
import type { ScheduleType } from '@indy-kitty/shared';
import { buttonClass, cx } from '../../components/ui';
import styles from './CreateTaskWizard.module.css';

type DeadlineOption = 'today' | 'tomorrow' | 'custom';

interface ScheduleStepProps {
  deadline: string;
  scheduleType: ScheduleType;
  onDeadlineChange: (value: string) => void;
  onScheduleTypeChange: (value: ScheduleType) => void;
  onBack: () => void;
  onNext: () => void;
}

export const ScheduleStep = ({
  deadline,
  scheduleType,
  onDeadlineChange,
  onScheduleTypeChange,
  onBack,
  onNext,
}: ScheduleStepProps) => {
  const [deadlineOption, setDeadlineOption] = useState<DeadlineOption>('today');
  const [customDate, setCustomDate] = useState('');

  // Initialize deadline option based on current deadline value
  useEffect(() => {
    if (deadline) {
      const deadlineDate = new Date(deadline);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      deadlineDate.setHours(0, 0, 0, 0);

      if (deadlineDate.getTime() === today.getTime()) {
        setDeadlineOption('today');
      } else if (deadlineDate.getTime() === tomorrow.getTime()) {
        setDeadlineOption('tomorrow');
      } else {
        setDeadlineOption('custom');
        setCustomDate(deadline);
      }
    } else {
      // Default to today
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      onDeadlineChange(today.toISOString().slice(0, 16));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDeadlineOptionChange = (option: DeadlineOption) => {
    setDeadlineOption(option);

    const now = new Date();
    let newDeadline: Date;

    if (option === 'today') {
      newDeadline = new Date();
      newDeadline.setHours(23, 59, 59, 999);
      onDeadlineChange(newDeadline.toISOString().slice(0, 16));
    } else if (option === 'tomorrow') {
      newDeadline = new Date();
      newDeadline.setDate(newDeadline.getDate() + 1);
      newDeadline.setHours(23, 59, 59, 999);
      onDeadlineChange(newDeadline.toISOString().slice(0, 16));
    } else {
      // For custom, keep existing date or set to now
      if (!customDate) {
        setCustomDate(now.toISOString().slice(0, 16));
      }
    }
  };

  const handleCustomDateChange = (value: string) => {
    setCustomDate(value);
    onDeadlineChange(value);
  };

  return (
    <div className={styles.stepContent}>
      <p className={styles.description}>
        When do you need to get this done? Set a deadline and recurring schedule if needed.
      </p>

      <div className={styles.formGroup}>
        <label>Get done by</label>
        <div className={styles.radioGroup}>
          <label className={styles.radioLabel}>
            <input
              type="radio"
              name="deadline"
              value="today"
              checked={deadlineOption === 'today'}
              onChange={() => handleDeadlineOptionChange('today')}
            />
            <span>Today</span>
          </label>
          <label className={styles.radioLabel}>
            <input
              type="radio"
              name="deadline"
              value="tomorrow"
              checked={deadlineOption === 'tomorrow'}
              onChange={() => handleDeadlineOptionChange('tomorrow')}
            />
            <span>Tomorrow</span>
          </label>
          <label className={styles.radioLabel}>
            <input
              type="radio"
              name="deadline"
              value="custom"
              checked={deadlineOption === 'custom'}
              onChange={() => handleDeadlineOptionChange('custom')}
            />
            <span>Custom date</span>
          </label>
        </div>

        {deadlineOption === 'custom' && (
          <input
            type="datetime-local"
            value={customDate}
            onChange={(e) => handleCustomDateChange(e.target.value)}
            className={styles.input}
          />
        )}
      </div>

      <div className={styles.formGroup}>
        <label htmlFor="schedule">Recurring task?</label>
        <select
          id="schedule"
          value={scheduleType}
          onChange={(e) => onScheduleTypeChange(e.target.value as ScheduleType)}
          className={styles.select}
        >
          <option value="none">Not recurring</option>
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
        </select>
      </div>

      <div className={styles.footer}>
        <button className={cx(buttonClass({ variant: 'secondary' }), styles.secondaryButton)} onClick={onBack}>
          Back
        </button>
        <button className={cx(buttonClass({ variant: 'primary' }), styles.primaryButton)} onClick={onNext}>
          Preview
        </button>
      </div>
    </div>
  );
};
