import { uiStyles as ui } from '../../ui';
import styles from './Clients.module.css';

interface InviteSentNoticeProps {
  email: string;
  url: string | null;
  emailSent: boolean;
}

/** Shown after adding a client: what happens next, plus the link when email isn't configured. */
export const InviteSentNotice = ({ email, url, emailSent }: InviteSentNoticeProps) => (
  <div className={styles.form}>
    <p className={styles.prose}>
      {emailSent
        ? `We emailed an invite to ${email}.`
        : `We couldn't email ${email}. Share the link below with them yourself.`}{' '}
      If they already use the app, they&apos;ll also see it there. Once they accept, you can assign programmes and follow
      their training.
    </p>
    {url && !emailSent && <code className={styles.inviteLink}>{url}</code>}
    {!url && <p className={ui.error}>The invite couldn&apos;t be created. Open the client and choose Send invite.</p>}
  </div>
);
