import { useState, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useLoginMutation } from '@indy-kitty/shared';
import { useAppDispatch } from '../../app/hooks';
import { setCredentials, setError } from '../../features/auth/authSlice';
import styles from '../Signup/Auth.module.css';

export const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [login, { isLoading }] = useLoginMutation();
  const dispatch = useAppDispatch();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    dispatch(setError(null));

    try {
      const response = await login({ email, password, clientType: 'web' }).unwrap();
      // PublicRoute sends the user on: back to where they were, or their landing page.
      dispatch(setCredentials(response));
    } catch (err) {
      const error = err as { data?: { error?: string } };
      dispatch(setError(error.data?.error || 'Login failed'));
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <h1 className={styles.title}>Login</h1>
        <form onSubmit={handleSubmit} className={styles.form}>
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
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </div>
          <button type="submit" className={styles.button} disabled={isLoading}>
            {isLoading ? 'Logging in...' : 'Login'}
          </button>
        </form>
        <p className={styles.link}>
          Don&apos;t have an account? <Link to="/signup">Sign up</Link>
        </p>
        <p className={styles.link}>
          Personal trainer? <Link to="/coach/signup">Create a coach account</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
