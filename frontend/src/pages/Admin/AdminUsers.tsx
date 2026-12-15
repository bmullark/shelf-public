import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useGetAdminUsersQuery } from '@indy-kitty/shared';
import { Button } from '../../components/WorkoutBuilder/Button';
import { PageHeader, uiStyles as ui } from '../../components/ui';
import { subscriptionLabel } from '../../components/admin/format';
import styles from '../../components/admin/Admin.module.css';

export const AdminUsers = () => {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const { data, isFetching, isError } = useGetAdminUsersQuery({ search: search.trim(), page });
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className={ui.page}>
      <PageHeader
        eyebrow="Admin"
        title="Users"
        subtitle={data ? `${data.total} accounts` : undefined}
        actions={<Link to="/admin/tickets">Bug reports</Link>}
      />
      <input
        className={ui.search}
        type="search"
        placeholder="Search by name or email"
        aria-label="Search users"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
        }}
      />
      {isError && <p className={ui.error}>Could not load users.</p>}
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Type</th>
              <th>Payment</th>
              <th>Status</th>
              <th>Joined</th>
            </tr>
          </thead>
          <tbody>
            {data?.users.map((u) => (
              <tr key={u._id}>
                <td>
                  <Link to={`/admin/users/${u._id}`}>{u.name}</Link>
                  {u.isAdmin && <span className={ui.badge}> admin</span>}
                </td>
                <td>{u.email}</td>
                <td>{u.role === 'coach' ? 'Coach' : 'Member'}</td>
                <td>{u.role === 'coach' ? subscriptionLabel(u.subscription?.status) : '—'}</td>
                <td>{u.disabledAt ? 'Disabled' : 'Active'}</td>
                <td>{new Date(u.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={styles.pager}>
        <Button variant="secondary" disabled={page <= 1 || isFetching} onClick={() => setPage(page - 1)}>
          Previous
        </Button>
        <span className={ui.muted}>
          Page {page} of {pages}
        </span>
        <Button variant="secondary" disabled={page >= pages || isFetching} onClick={() => setPage(page + 1)}>
          Next
        </Button>
      </div>
    </div>
  );
};
