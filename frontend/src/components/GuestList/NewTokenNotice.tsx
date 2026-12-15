import { useState } from 'react';
import styles from './GuestList.module.css';

/** Shows a freshly created token once, with a copy button. */
export const NewTokenNotice = ({ token, onDone }: { token: string; onDone: () => void }) => {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(token);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className={styles.newToken} role="status">
      <p className={styles.newTokenWarning}>Copy this token now. You won’t see it again.</p>
      <div className={styles.newTokenValue}>
        <code>{token}</code>
        <button type="button" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
      </div>
      <button type="button" className={styles.newTokenDone} onClick={onDone}>
        I’ve saved it
      </button>
    </div>
  );
};
