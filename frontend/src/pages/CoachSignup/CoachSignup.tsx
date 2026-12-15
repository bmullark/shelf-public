import { useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useRegisterMutation } from '@indy-kitty/shared';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { setCredentials } from '../../features/auth/authSlice';
import styles from '../Signup/Auth.module.css';

/**
 * Coach signup: creates a coach account, or upgrades an existing account when
 * "I already use Shelf" is ticked (its password proves ownership). Payment
 * details will be collected here once coaching is a paid plan.
 */
export const CoachSignup = () => {
  const signedInUser = useAppSelector((state) => state.auth.user);
  const [hasAccount, setHasAccount] = useState(Boolean(signedInUser));
  const [name, setName] = useState('');
  const [email, setEmail] = useState(signedInUser?.email ?? '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [register, { isLoading }] = useRegisterMutation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!hasAccount && password !== confirmPassword) return setError('Passwords do not match');
    if (password.length < 8) return setError('Password must be at least 8 characters');

    try {
      const response = await register({
        name: hasAccount ? undefined : name,
        email,
        password,
        clientType: 'web',
        role: 'coach',
      }).unwrap();
      dispatch(setCredentials(response));
      navigate('/clients', { replace: true });
    } catch (err) {
      setError((err as { data?: { error?: string } }).data?.error || 'Could not create the coach account');
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <h1 className={styles.title}>Coach account</h1>
        <p className={styles.link}>
          Invite your clients, build and assign programmes, and follow their training.
        </p>
        {error && <div className={styles.error}>{error}</div>}
        <form onSubmit={handleSubmit} className={styles.form}>
          <label className={styles.checkboxRow}>
            <input type="checkbox" checked={hasAccount} onChange={(e) => setHasAccount(e.target.checked)} />
            I already use Shelf: upgrade my existing account
          </label>
          {!hasAccount && (
            <div className={styles.field}>
              <label htmlFor="name">Name</label>
              <input id="name" value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" />
            </div>
          )}
          <div className={styles.field}>
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="password">{hasAccount ? 'Your current password' : 'Password'}</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              autoComplete={hasAccount ? 'current-password' : 'new-password'}
            />
          </div>
          {!hasAccount && (
            <div className={styles.field}>
              <label htmlFor="confirmPassword">Confirm password</label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                autoComplete="new-password"
              />
            </div>
          )}
          <button type="submit" className={styles.button} disabled={isLoading}>
            {isLoading ? 'Setting up…' : hasAccount ? 'Upgrade to coach' : 'Create coach account'}
          </button>
        </form>
        <p className={styles.link}>
          Not a coach? <Link to="/signup">Create a regular account</Link>
        </p>
      </div>
    </div>
  );
};
