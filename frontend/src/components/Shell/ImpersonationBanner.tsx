import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { selectImpersonator, stopImpersonation } from '../../features/auth/authSlice';
import { Button } from '../ui';
import styles from './AppShell.module.css';

/** Always visible while an admin is viewing the app as a persona. */
export const ImpersonationBanner = () => {
  const admin = useAppSelector(selectImpersonator);
  const user = useAppSelector((s) => s.auth.user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  if (!admin) return null;

  return (
    <div className={styles.banner} role="status">
      <span>
        Viewing as <strong>{user?.name}</strong>. Anything you change is saved as them.
      </span>
      <Button
        size="sm"
        variant="secondary"
        onClick={() => {
          dispatch(stopImpersonation());
          navigate('/');
        }}
      >
        Back to {admin.name}
      </Button>
    </div>
  );
};
