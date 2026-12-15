import { useState } from 'react';
import {
  getApiBaseUrl,
  tokenLastUsedLabel,
  useCreateIntegrationTokenMutation,
  useGetIntegrationTokensQuery,
  useRevokeIntegrationTokenMutation,
} from '@indy-kitty/shared';
import { NewTokenNotice } from './NewTokenNotice';
import styles from './GuestList.module.css';
import { confirmDialog } from '../ui';

/**
 * Tokens that let an outside system (an n8n workflow relaying an RSVP form)
 * write guests to this list. List admins only; the API refuses everyone else.
 */
export const ConnectForm = ({ listId }: { listId: string }) => {
  const { data, error } = useGetIntegrationTokensQuery(listId);
  const [createToken, { isLoading: isCreating }] = useCreateIntegrationTokenMutation();
  const [revokeToken] = useRevokeIntegrationTokenMutation();
  const [name, setName] = useState('n8n RSVP sync');
  const [newToken, setNewToken] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  if (error) return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setProblem(null);
    try {
      const result = await createToken({ listId, name: name.trim() }).unwrap();
      setNewToken(result.token);
    } catch {
      setProblem('Couldn’t create a token. Try again.');
    }
  };

  const handleRevoke = async (tokenId: string, tokenName: string) => {
    if (!(await confirmDialog({ title: `Revoke “${tokenName}”?`, message: 'Anything using it stops syncing straight away.', confirmLabel: 'Revoke', destructive: true }))) return;
    try {
      await revokeToken({ listId, tokenId }).unwrap();
    } catch {
      setProblem('Couldn’t revoke the token. Try again.');
    }
  };

  const tokens = data?.tokens ?? [];

  return (
    <section className={styles.connect} aria-labelledby="connect-form-title">
      <h2 id="connect-form-title" className={styles.connectTitle}>Connect an RSVP form</h2>
      <p className={styles.connectHint}>
        An automation (such as an n8n workflow) can add guests and their replies here. It sends them to{' '}
        <code>PUT {getApiBaseUrl()}/integrations/guests</code> with a token from below. Each token can only
        write to this guest list.
      </p>

      {newToken && <NewTokenNotice token={newToken} onDone={() => setNewToken(null)} />}

      {tokens.length > 0 && (
        <ul className={styles.tokens}>
          {tokens.map((t) => (
            <li key={t._id} className={styles.token}>
              <div>
                <span className={styles.tokenName}>{t.name}</span>
                <span className={styles.tokenMeta}>
                  <code>{t.prefix}…</code> · {tokenLastUsedLabel(t.lastUsedAt)}
                </span>
              </div>
              <button type="button" className={styles.revoke} onClick={() => handleRevoke(t._id, t.name)}>
                Revoke
              </button>
            </li>
          ))}
        </ul>
      )}

      <form className={styles.tokenForm} onSubmit={handleCreate}>
        <label className={styles.tokenLabel}>
          Token name
          <input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} required />
        </label>
        <button type="submit" className={styles.createToken} disabled={isCreating || !name.trim()}>
          {isCreating ? 'Creating…' : 'Create token'}
        </button>
      </form>
      {problem && <p className={styles.problem} role="alert">{problem}</p>}
    </section>
  );
};
