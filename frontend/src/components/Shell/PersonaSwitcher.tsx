import { useNavigate } from 'react-router-dom';
import { UserCog } from 'lucide-react';
import { useGetPersonasQuery, useImpersonatePersonaMutation } from '@indy-kitty/shared';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { selectCanSwitchPersona, startImpersonation, stopImpersonation } from '../../features/auth/authSlice';
import { Select } from '../ui';
import styles from './Sidebar.module.css';

const BACK = '__back';

/** Admins only: view the app as one of the seeded personas (docs/development/personas.md#impersonation). */
export const PersonaSwitcher = () => {
  const canSwitch = useAppSelector(selectCanSwitchPersona);
  const user = useAppSelector((s) => s.auth.user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { data } = useGetPersonasQuery(undefined, { skip: !canSwitch });
  const [impersonate, { isLoading, isError }] = useImpersonatePersonaMutation();

  if (!canSwitch) return null;
  const personas = data?.personas ?? [];
  const current = personas.some((p) => p._id === user?._id) ? user?._id : '';

  const onChange = async (value: string) => {
    if (value === BACK) dispatch(stopImpersonation());
    else if (value) dispatch(startImpersonation(await impersonate(value).unwrap()));
    navigate('/');
  };

  return (
    <label className={styles.persona}>
      <span className={styles.personaLabel}>
        <UserCog size={14} /> View as
      </span>
      <Select value={current} disabled={isLoading} onChange={(e) => onChange(e.target.value).catch(() => undefined)} aria-label="View as persona">
        <option value="" disabled>
          {personas.length ? 'Choose a persona…' : 'No personas seeded'}
        </option>
        {current && <option value={BACK}>← Back to my account</option>}
        {personas.map((p) => (
          <option key={p._id} value={p._id}>
            {p.name}
            {p.role === 'coach' ? ' (coach)' : ''}
          </option>
        ))}
      </Select>
      {isError && <span className={styles.personaError}>Couldn’t switch persona.</span>}
    </label>
  );
};
