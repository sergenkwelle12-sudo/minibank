'use server';
import { revalidatePath } from 'next/cache';
import { sql } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import type { FormState } from '@/components/ActionForm';

export async function toggleStatus(accountId: number, _s?: FormState, _d?: FormData): Promise<FormState> {
  await requireAdmin();
  await sql`UPDATE accounts SET status = CASE WHEN status = 'active' THEN 'blocked' ELSE 'active' END WHERE id = ${accountId}`;
  revalidatePath('/admin');
  return null;
}

/** Approving a loan credits the customer's account; both happen together or not at all. */
export async function loanDecision(loanId: number, decision: 'approve' | 'reject', _s?: FormState, _d?: FormData): Promise<FormState> {
  await requireAdmin();
  try {
    await sql.begin(async (tx) => {
      const [loan] = await tx<{ user_id: number; amount: string }[]>`
        SELECT user_id, amount FROM loans WHERE id = ${loanId} AND status = 'pending' FOR UPDATE`;
      if (!loan) throw new Error('Loan already processed');
      if (decision === 'approve') {
        const [acc] = await tx<{ id: number }[]>`SELECT id FROM accounts WHERE user_id = ${loan.user_id} AND status = 'active' FOR UPDATE`;
        if (!acc) throw new Error('Account unavailable');
        await tx`UPDATE accounts SET balance = balance + ${loan.amount} WHERE id = ${acc.id}`;
        await tx`INSERT INTO transactions (to_account, amount, type) VALUES (${acc.id}, ${loan.amount}, 'loan')`;
        await tx`UPDATE loans SET status = 'approved' WHERE id = ${loanId}`;
      } else {
        await tx`UPDATE loans SET status = 'rejected' WHERE id = ${loanId}`;
      }
    });
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Something went wrong' };
  }
  revalidatePath('/admin/loans');
  return null;
}
