import { useState, FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAppSelector } from '../../app/hooks';
import { useUpdateProfileMutation } from '@indy-kitty/shared';
import { BackLink, Card, buttonClass, cx } from '../../components/ui';
import { ThemePicker } from '../../components/ThemePicker';
import styles from './Settings.module.css';

export const Settings = () => {
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);
  const [updateProfile, { isLoading }] = useUpdateProfileMutation();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [imageUrl, setImageUrl] = useState(user?.image_url || '');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!name.trim()) {
      setError('Name is required');
      return;
    }

    if (!email.trim()) {
      setError('Email is required');
      return;
    }

    try {
      const userData: Record<string, unknown> = {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        image_url: imageUrl.trim() || undefined,
      };

      await updateProfile(userData).unwrap();
      setSuccess(true);

      // Navigate back after a short delay
      setTimeout(() => {
        navigate(-1);
      }, 1500);
    } catch (err) {
      const apiError = err as { data?: { error?: string } };
      setError(apiError.data?.error || 'Failed to update settings');
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <BackLink fallback="/home" fallbackLabel="Home" />
        <h1>Settings</h1>
      </div>

      <form onSubmit={handleSubmit} className={styles.form}>
        {error && <div className={styles.error}>{error}</div>}
        {success && <div className={styles.success}>Settings updated successfully!</div>}

        <div className={styles.section}>
          <h2>Profile Information</h2>

          <div className={styles.formGroup}>
            <label htmlFor="name">Name *</label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="email">Email *</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="phone">Phone</label>
            <input
              id="phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Enter your phone number"
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="imageUrl">Profile Image URL</label>
            <input
              id="imageUrl"
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://example.com/image.jpg"
            />
            <p className={styles.hint}>Enter a URL to an image for your profile picture</p>
            {imageUrl && (
              <div className={styles.imagePreview}>
                <img src={imageUrl} alt="Profile preview" />
              </div>
            )}
          </div>
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className={cx(buttonClass({ variant: 'secondary' }), styles.cancelButton)}
          >
            Cancel
          </button>
          <button type="submit" className={cx(buttonClass({ variant: 'primary' }), styles.saveButton)} disabled={isLoading}>
            {isLoading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>

      <Card
        title="Appearance"
        action={
          <Link to="/theme-lab" className={buttonClass({ variant: 'soft', size: 'sm' })}>
            Open theme lab
          </Link>
        }
        className={styles.appearance}
      >
        <ThemePicker />
      </Card>
    </div>
  );
};

export default Settings;
