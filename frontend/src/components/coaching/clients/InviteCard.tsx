import { useState } from 'react';
import { Copy, Mail } from 'lucide-react';
import {
  useResendClientInviteMutation,
  useRevokeClientInviteMutation,
  type TrainerClient,
} from '@indy-kitty/shared';
import { Button } from '../../WorkoutBuilder/Button';
import { Card, uiStyles as ui } from '../../ui';
import { relativeDay } from './format';
import styles from './Clients.module.css';

const MESSAGES: Record<string, (name: string) => string> = {
  pending: (name) => `Waiting for ${name} to accept. Once they do, you can assign programmes and follow their training.`,
  expired: (name) => `The invite expired before ${name} accepted. Send a new one.`,
  declined: (name) => `${name} declined the invite.`,
  revoked: () => 'You revoked the invite.',
  none: (name) => `${name} hasn't been invited yet.`,
};

/** Invite status for a client who hasn't linked their app account: send, resend, revoke, copy link. */
export const InviteCard = ({ client }: { client: TrainerClient }) => {
  const [resend, resendState] = useResendClientInviteMutation();
  const [revoke, revokeState] = useRevokeClientInviteMutation();
  const [link, setLink] = useState<{ url: string; emailSent: boolean } | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const status = client.invite?.status ?? 'none';

  if (!client.email) {
    return (
      <Card title="Invite">
        <p className={ui.muted}>Add {client.name}&apos;s email (Edit) to send them an invite to the app.</p>
      </Card>
    );
  }

  const send = async () => {
    setError('');
    try {
      const result = await resend(client._id).unwrap();
      if (result.inviteUrl) setLink({ url: result.inviteUrl, emailSent: result.emailSent });
    } catch (err) {
      setError((err as { data?: { error?: string } })?.data?.error ?? 'Could not send the invite.');
    }
  };

  const copy = async () => {
    if (!link) return;
    await navigator.clipboard.writeText(link.url);
    setCopied(true);
  };

  return (
    <Card title="Invite">
      <p className={styles.prose}>
        {MESSAGES[status]?.(client.name) ?? MESSAGES.none(client.name)}
        {client.invite && status === 'pending' && (
          <span className={ui.muted}> Sent {relativeDay(client.invite.sentAt).toLowerCase()} to {client.email}.</span>
        )}
      </p>
      <div className={styles.inviteActions}>
        <Button variant={status === 'pending' ? 'secondary' : 'primary'} disabled={resendState.isLoading} onClick={send}>
          <Mail size={14} /> {status === 'none' ? 'Send invite' : 'Resend invite'}
        </Button>
        {status === 'pending' && (
          <Button variant="secondary" disabled={revokeState.isLoading} onClick={() => revoke(client._id)}>
            Revoke
          </Button>
        )}
      </div>
      {link && (
        <div className={styles.inviteLink}>
          <p className={ui.muted}>
            {link.emailSent ? 'Invite emailed. You can also share this link:' : "Email isn't set up, so share this link yourself:"}
          </p>
          <code>{link.url}</code>
          <Button variant="secondary" onClick={copy}>
            <Copy size={14} /> {copied ? 'Copied' : 'Copy link'}
          </Button>
        </div>
      )}
      {error && <p className={ui.error}>{error}</p>}
    </Card>
  );
};
