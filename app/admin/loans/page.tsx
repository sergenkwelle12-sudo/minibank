import { sql } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { fcfa, day, ucfirst } from '@/lib/format';
import { loanDecision } from '@/app/actions/admin';
import { ActionForm, Submit } from '@/components/ActionForm';
import { Nav } from '@/components/Nav';

export const metadata = { title: 'Loan requests' };

export default async function AdminLoans() {
  const user = await requireAdmin();
  const loans = await sql<{ id: number; name: string; amount: string; reason: string; status: string; created_at: Date }[]>`
    SELECT l.id, u.name, l.amount, l.reason, l.status, l.created_at FROM loans l JOIN users u ON u.id = l.user_id
    ORDER BY (l.status = 'pending') DESC, l.created_at DESC`;

  return (
    <>
      <Nav user={user} />
      <div className="container">
        <h2 className="welcome">Loan requests</h2>
        <div className="panel">
          {loans.length === 0 ? (
            <p className="empty">No loan requests.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Date</th><th>Customer</th><th>Amount</th><th>Reason</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  {loans.map((l) => (
                    <tr key={l.id}>
                      <td>{day(l.created_at)}</td>
                      <td>{l.name}</td>
                      <td>{fcfa(l.amount)}</td>
                      <td>{l.reason}</td>
                      <td><span className={`badge ${l.status}`}>{ucfirst(l.status)}</span></td>
                      <td>
                        {l.status === 'pending' && (
                          <div className="row-actions">
                            <ActionForm action={loanDecision.bind(null, l.id, 'approve')}><Submit className="small-btn">Approve</Submit></ActionForm>
                            <ActionForm action={loanDecision.bind(null, l.id, 'reject')}><Submit className="small-btn">Reject</Submit></ActionForm>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
