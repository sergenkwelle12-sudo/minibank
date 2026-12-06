import { sql } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { fcfa, dayTime, ucfirst } from '@/lib/format';
import { deposit, withdraw, transfer } from '@/app/actions/bank';
import { ActionForm, Submit } from '@/components/ActionForm';
import { Nav } from '@/components/Nav';

export const metadata = { title: 'Dashboard' };

type Account = { id: number; account_number: string; balance: string; status: string };
type Tx = { id: number; from_account: number | null; to_account: number | null; amount: string; type: string; created_at: Date };

export default async function Dashboard() {
  const user = await requireUser();
  const [acc] = await sql<Account[]>`SELECT id, account_number, balance, status FROM accounts WHERE user_id = ${user.id}`;
  const history = acc
    ? await sql<Tx[]>`SELECT * FROM transactions WHERE from_account = ${acc.id} OR to_account = ${acc.id} ORDER BY created_at DESC, id DESC LIMIT 10`
    : [];

  return (
    <>
      <Nav user={user} />
      <div className="container">
        <h2 className="welcome">Hello, {user.name}</h2>

        {acc ? (
          <>
            <div className="balance-card">
              <small>Available balance</small>
              <div className="amount">{fcfa(acc.balance)}</div>
              <div className="number">Account No. {acc.account_number}</div>
            </div>
            {acc.status !== 'active' && (
              <p className="notice">Your account is blocked. Please contact the bank. Deposits, withdrawals and transfers are disabled.</p>
            )}

            <div className="actions">
              <div className="action">
                <h3>Deposit</h3>
                <ActionForm action={deposit}>
                  <input type="number" name="amount" min="1" step="0.01" placeholder="Amount" required />
                  <Submit>Deposit</Submit>
                </ActionForm>
              </div>
              <div className="action">
                <h3>Withdraw</h3>
                <ActionForm action={withdraw}>
                  <input type="number" name="amount" min="1" step="0.01" placeholder="Amount" required />
                  <Submit>Withdraw</Submit>
                </ActionForm>
              </div>
              <div className="action">
                <h3>Transfer</h3>
                <ActionForm action={transfer}>
                  <input type="text" name="to_number" placeholder="Destination account number" required autoCapitalize="characters" />
                  <input type="number" name="amount" min="1" step="0.01" placeholder="Amount" required />
                  <Submit>Send</Submit>
                </ActionForm>
              </div>
            </div>

            <div className="panel">
              <h3>Recent transactions</h3>
              {history.length === 0 ? (
                <p className="empty">No transactions yet.</p>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Date</th><th>Type</th><th>Amount</th></tr></thead>
                    <tbody>
                      {history.map((t) => {
                        const incoming = t.to_account === acc.id;
                        return (
                          <tr key={t.id}>
                            <td>{dayTime(t.created_at)}</td>
                            <td>{ucfirst(t.type)}</td>
                            <td className={incoming ? 'in' : 'out'}>{incoming ? '+' : '−'} {fcfa(t.amount)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        ) : (
          <p className="notice">You do not have a bank account yet.</p>
        )}
      </div>
    </>
  );
}
