import { useState } from 'react';
import { ShieldCheck, ShieldOff, UserMinus } from 'lucide-react';
import { useRemoveGroupMemberMutation, useUpdateGroupMutation, type Group, type LedgerPerson, isGroupAdmin, membersOf } from '@indy-kitty/shared';
import { Badge, Button, Card, confirmDialog, IconButton } from '../../components/ui';
import { AddMemberModal } from './AddMemberModal';
import { canManage, ownerOf, toggledAdmins } from './groupAdmin';
import styles from './GroupDetail.module.css';

/** Who's in the group: owner, then admins, then everyone else. Admins can add, remove and promote. */
export const MembersCard = ({ group, me }: { group: Group; me: string }) => {
  const [adding, setAdding] = useState(false);
  const [updateGroup] = useUpdateGroupMutation();
  const [removeMember] = useRemoveGroupMemberMutation();
  const owner = ownerOf(group);
  const rank = (id: string) => (id === owner ? 2 : isGroupAdmin(group, id) ? 1 : 0);
  const people = [...membersOf(group)].sort((a, b) => rank(b._id) - rank(a._id) || a.name.localeCompare(b.name));

  const remove = async (p: LedgerPerson) => {
    const ok = await confirmDialog({
      title: `Remove ${p.name}?`,
      message: `They lose access to the lists shared with ${group.name}. Their past expenses stay in the kitty.`,
      confirmLabel: 'Remove',
      destructive: true,
    });
    if (ok) await removeMember({ groupId: group._id, userId: p._id });
  };

  return (
    <Card
      title={`People · ${people.length}`}
      action={
        isGroupAdmin(group, me) && (
          <Button size="sm" variant="ghost" onClick={() => setAdding(true)}>
            Add people
          </Button>
        )
      }
    >
      <ul className={styles.rows}>
        {people.map((p) => {
          const admin = isGroupAdmin(group, p._id);
          return (
            <li key={p._id} className={styles.row}>
              <span className={styles.who}>
                <span className={styles.name}>{p._id === me ? `${p.name} (you)` : p.name}</span>
                {p.email && <span className={styles.meta}>{p.email}</span>}
              </span>
              <span className={styles.end}>
                {p._id === owner ? <Badge tone="accent">Owner</Badge> : admin && <Badge>Admin</Badge>}
                {canManage(group, me, p._id) && (
                  <>
                    <IconButton
                      size="sm"
                      label={admin ? `Make ${p.name} a member` : `Make ${p.name} an admin`}
                      onClick={() => updateGroup({ id: group._id, data: { admins: toggledAdmins(group, p._id) } })}
                    >
                      {admin ? <ShieldOff size={14} /> : <ShieldCheck size={14} />}
                    </IconButton>
                    {p._id !== me && (
                      <IconButton size="sm" label={`Remove ${p.name}`} onClick={() => remove(p)}>
                        <UserMinus size={14} />
                      </IconButton>
                    )}
                  </>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      {adding && <AddMemberModal group={group} onClose={() => setAdding(false)} />}
    </Card>
  );
};
