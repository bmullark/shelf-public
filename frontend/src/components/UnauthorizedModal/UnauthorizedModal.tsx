import { useNavigate } from 'react-router-dom';
import { buttonClass, cx } from '../ui';
import styles from './UnauthorizedModal.module.css';

interface UnauthorizedModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UnauthorizedModal = ({ isOpen, onClose }: UnauthorizedModalProps) => {
  const navigate = useNavigate();

  if (!isOpen) return null;

  const handleLogin = () => {
    onClose();
    navigate('/login');
  };

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.icon}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h2 className={styles.title}>Session Expired</h2>
        <p className={styles.message}>
          Your session has expired or you have been logged out. Please log in again to continue.
        </p>
        <button className={cx(buttonClass({ variant: 'primary' }), styles.loginButton)} onClick={handleLogin}>
          Go to Login
        </button>
      </div>
    </div>
  );
};

export default UnauthorizedModal;
