import { sql } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { fcfa, ucfirst } from '@/lib/format';
import { toggleStatus } from '@/app/actions/admin';
import { ActionForm, Submit } from '@/components/ActionForm';
import { Nav } from '@/components/Nav';

export const metadata = { title: 'Admin' };

type Row = { user_id: number; name: string; email: string; role: string; account_id: number | null; account_number: string | null; balance: string | null; status: string | null };

export default async function Admin() {
  const user = await requireAdmin();
  const [users, [totals]] = await Promise.all([
    sql<Row[]>`SELECT u.id AS user_id, u.name, u.email, u.role, a.id AS account_id, a.account_number, a.balance, a.status
      FROM users u LEFT JOIN accounts a ON a.user_id = u.id ORDER BY u.id`,
    sql`SELECT (SELECT COALESCE(SUM(balance), 0) FROM accounts) AS money, (SELECT COUNT(*)::int FROM transactions) AS tx`,
  ]);

  return (
    <>
      <Nav user={user} />
      <div className="container">
        <h2 className="welcome">Administration</h2>
        <div className="stats">
          <div className="stat"><small>Users</small><strong>{users.length}</strong></div>
          <div className="stat"><small>Total money held</small><strong>{fcfa(totals!.money)}</strong></div>
          <div className="stat"><small>Transactions</small><strong>{totals!.tx}</strong></div>
        </div>

        <div className="panel">
          <h3>Users and accounts</h3>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Email</th><th>Account</th><th>Balance</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.user_id}>
                    <td>{u.name}{u.role === 'admin' ? ' (admin)' : ''}</td>
                    <td>{u.email}</td>
                    <td>{u.account_number ?? '-'}</td>
                    <td>{fcfa(u.balance ?? 0)}</td>
                    <td><span className={`badge ${u.status ?? 'none'}`}>{ucfirst(u.status ?? 'none')}</span></td>
                    <td>
                      {u.account_id && (
                        <ActionForm action={toggleStatus.bind(null, u.account_id)}>
                          <Submit className="small-btn">{u.status === 'active' ? 'Block' : 'Unblock'}</Submit>
                        </ActionForm>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
