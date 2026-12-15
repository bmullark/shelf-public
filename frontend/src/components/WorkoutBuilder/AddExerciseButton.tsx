import { Plus } from 'lucide-react';
import styles from './AddExerciseButton.module.css';

interface AddExerciseButtonProps {
  label?: string;
  onClick: () => void;
}

/** Dashed call-to-action for adding an exercise (or creating a new one). */
export const AddExerciseButton = ({ label = 'Add Exercise', onClick }: AddExerciseButtonProps) => (
  <button type="button" className={styles.button} onClick={onClick}>
    <Plus size={16} />
    <span>{label}</span>
  </button>
);
