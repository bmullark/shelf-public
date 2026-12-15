import { useParams } from 'react-router-dom';
import { useGetAdminUserQuery } from '@indy-kitty/shared';
import { PageHeader, StatGrid, StatTile, uiStyles as ui, BackLink } from '../../components/ui';
import { AdminUserForm } from '../../components/admin/AdminUserForm';
import { AuditTrail } from '../../components/admin/AuditTrail';
import { subscriptionLabel } from '../../components/admin/format';

export const AdminUserDetail = () => {
  const { userId = '' } = useParams();
  const { data, isLoading, isError } = useGetAdminUserQuery(userId);

  if (isLoading) return <div className={ui.page}><p className={ui.muted}>Loading…</p></div>;
  if (isError || !data) return <div className={ui.page}><p className={ui.error}>User not found.</p></div>;

  const { user, stats, audit } = data;
  return (
    <div className={ui.page}>
      <BackLink fallback="/admin" fallbackLabel="Users" className={ui.linkButton} />
      <PageHeader
        eyebrow="Admin"
        title={user.name}
        subtitle={`${user.email}${user.disabledAt ? ' · Disabled' : ''}${user.isAdmin ? ' · Admin' : ''}`}
      />
      <StatGrid>
        <StatTile label="Joined" value={new Date(user.createdAt).toLocaleDateString()} />
        <StatTile label="Lists owned" value={stats.listsOwned} />
        <StatTile label="Clients" value={stats.clients} />
        <StatTile label="Payment" value={user.role === 'coach' ? subscriptionLabel(user.subscription?.status) : '—'} />
      </StatGrid>
      {/* key resets the form's local state after a save refetches the user */}
      <AdminUserForm key={JSON.stringify(user)} user={user} />
      <AuditTrail entries={audit} />
    </div>
  );
};
