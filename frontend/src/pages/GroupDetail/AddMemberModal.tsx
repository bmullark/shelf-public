import { useMemo, useState } from 'react';
import { useAddGroupMemberMutation, useCreateInvitationMutation, useGetContactsQuery, useSearchUsersQuery, type Group, type User, membersOf } from '@indy-kitty/shared';
import { Button, Field, Input, Modal, uiStyles } from '../../components/ui';
import styles from './GroupDetail.module.css';

/** Add people from your contacts or by email, or copy an invite link for someone not on Shelf yet. */
export const AddMemberModal = ({ group, onClose }: { group: Group; onClose: () => void }) => {
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { data: contactsData } = useGetContactsQuery();
  const query = search.trim();
  const { data: searchData, isFetching } = useSearchUsersQuery(query, { skip: query.length < 3 });
  const [addMember, { isLoading: adding, originalArgs }] = useAddGroupMemberMutation();
  const [createInvitation, { isLoading: inviting }] = useCreateInvitationMutation();

  const memberIds = useMemo(() => new Set(membersOf(group).map((m) => m._id)), [group]);
  const matches = (u: User) => !query || `${u.name} ${u.email}`.toLowerCase().includes(query.toLowerCase());
  const contacts = (contactsData?.contacts ?? []).filter((c) => !memberIds.has(c._id) && matches(c));
  const others = (searchData?.users ?? []).filter((u) => !memberIds.has(u._id) && !contacts.some((c) => c._id === u._id));

  const add = async (user: User) => {
    setError(null);
    try {
      await addMember({ groupId: group._id, userId: user._id }).unwrap();
    } catch {
      setError(`Could not add ${user.name}`);
    }
  };

  const copyInvite = async () => {
    setError(null);
    try {
      const { webUrl } = await createInvitation({ type: 'group', groupId: group._id, channel: 'link' }).unwrap();
      await navigator.clipboard.writeText(webUrl);
      setCopied(true);
    } catch {
      setError('Could not create an invite link');
    }
  };

  const row = (u: User) => (
    <li key={u._id} className={styles.row}>
      <span className={styles.who}>
        <span className={styles.name}>{u.name}</span>
        <span className={styles.meta}>{u.email}</span>
      </span>
      <Button size="sm" variant="soft" disabled={adding && originalArgs?.userId === u._id} onClick={() => add(u)}>
        Add
      </Button>
    </li>
  );

  return (
    <Modal open onClose={onClose} title={`Add people to ${group.name}`}>
      <div className={styles.form}>
        <Field label="Search" hint="Your contacts, or anyone on Shelf by email (3+ letters)">
          {(a) => <Input {...a} autoFocus value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or email" />}
        </Field>
        {contacts.length > 0 && (
          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>Your contacts</h3>
            <ul className={styles.rows}>{contacts.map(row)}</ul>
          </div>
        )}
        {others.length > 0 && (
          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>On Shelf</h3>
            <ul className={styles.rows}>{others.map(row)}</ul>
          </div>
        )}
        {!contacts.length && !others.length && (
          <p className={uiStyles.muted}>{isFetching ? 'Searching…' : 'Nobody to add yet. Invite them with a link instead.'}</p>
        )}
        <div className={styles.inviteRow}>
          <span className={styles.meta}>Not on Shelf yet? Send them a link to join this group.</span>
          <Button size="sm" variant="ghost" onClick={copyInvite} disabled={inviting}>
            {copied ? 'Link copied' : 'Copy invite link'}
          </Button>
        </div>
        {error && <p className={styles.error}>{error}</p>}
      </div>
    </Modal>
  );
};
