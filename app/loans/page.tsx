import { sql } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { fcfa, day, ucfirst } from '@/lib/format';
import { requestLoan } from '@/app/actions/bank';
import { ActionForm, Submit } from '@/components/ActionForm';
import { Nav } from '@/components/Nav';

export const metadata = { title: 'Loans' };

export default async function Loans() {
  const user = await requireUser();
  const loans = await sql<{ id: number; amount: string; reason: string; status: string; created_at: Date }[]>`
    SELECT id, amount, reason, status, created_at FROM loans WHERE user_id = ${user.id} ORDER BY created_at DESC`;

  return (
    <>
      <Nav user={user} />
      <div className="container">
        <h2 className="welcome">Loans</h2>
        <div className="action">
          <h3>Request a loan</h3>
          <ActionForm action={requestLoan}>
            <input type="number" name="amount" min="1" max="1000000" placeholder="Amount (FCFA)" required />
            <input type="text" name="reason" placeholder="Reason for the loan" required maxLength={500} />
            <Submit>Send request</Submit>
          </ActionForm>
        </div>

        <div className="panel">
          <h3>My requests</h3>
          {loans.length === 0 ? (
            <p className="empty">No loan requests yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Date</th><th>Amount</th><th>Reason</th><th>Status</th></tr></thead>
                <tbody>
                  {loans.map((l) => (
                    <tr key={l.id}>
                      <td>{day(l.created_at)}</td>
                      <td>{fcfa(l.amount)}</td>
                      <td>{l.reason}</td>
                      <td><span className={`badge ${l.status}`}>{ucfirst(l.status)}</span></td>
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
