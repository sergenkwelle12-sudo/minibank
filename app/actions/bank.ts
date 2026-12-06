'use server';
import { revalidatePath } from 'next/cache';
import { sql } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { fcfa, parseAmount } from '@/lib/format';
import type { FormState } from '@/components/ActionForm';

/** A friendly message for errors we raise on purpose; a generic one for anything else. */
class BankError extends Error {}
function fail(err: unknown): FormState {
  if (err instanceof BankError) return { error: err.message };
  console.error(err);
  return { error: 'Something went wrong. Please try again.' };
}

/** Locks the user's active account for the rest of the database transaction. */
async function lockAccount(tx: typeof sql, userId: number) {
  const [acc] = await tx<{ id: number; balance: string }[]>`
    SELECT id, balance FROM accounts WHERE user_id = ${userId} AND status = 'active' FOR UPDATE`;
  if (!acc) throw new BankError('Account unavailable');
  return acc;
}

export async function deposit(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const amount = parseAmount(data.get('amount'));
  if (!amount || amount > 100_000_000) return { error: 'Invalid amount' };
  try {
    await sql.begin(async (tx) => {
      const acc = await lockAccount(tx as unknown as typeof sql, user.id);
      await tx`UPDATE accounts SET balance = balance + ${amount} WHERE id = ${acc.id}`;
      await tx`INSERT INTO transactions (to_account, amount, type) VALUES (${acc.id}, ${amount}, 'deposit')`;
    });
  } catch (err) {
    return fail(err);
  }
  revalidatePath('/dashboard');
  return { ok: `Deposited ${fcfa(amount)}` };
}

export async function withdraw(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const amount = parseAmount(data.get('amount'));
  if (!amount) return { error: 'Invalid amount' };
  try {
    await sql.begin(async (tx) => {
      const acc = await lockAccount(tx as unknown as typeof sql, user.id);
      if (Number(acc.balance) < amount) throw new BankError('Insufficient funds');
      await tx`UPDATE accounts SET balance = balance - ${amount} WHERE id = ${acc.id}`;
      await tx`INSERT INTO transactions (from_account, amount, type) VALUES (${acc.id}, ${amount}, 'withdraw')`;
    });
  } catch (err) {
    return fail(err);
  }
  revalidatePath('/dashboard');
  return { ok: `Withdrew ${fcfa(amount)}` };
}

export async function transfer(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const amount = parseAmount(data.get('amount'));
  const toNumber = String(data.get('to_number') ?? '').trim().toUpperCase();
  if (!amount) return { error: 'Invalid amount' };
  try {
    await sql.begin(async (tx) => {
      const [me] = await tx<{ id: number }[]>`SELECT id FROM accounts WHERE user_id = ${user.id}`;
      const [dest] = await tx<{ id: number }[]>`SELECT id FROM accounts WHERE account_number = ${toNumber}`;
      if (!me) throw new BankError('Account unavailable');
      if (!dest) throw new BankError('Destination account not found');
      if (dest.id === me.id) throw new BankError('Cannot send to yourself');
      // Lock both accounts in id order, so two opposite transfers can't block each other.
      const locked = await tx<{ id: number; balance: string; status: string }[]>`
        SELECT id, balance, status FROM accounts WHERE id IN (${me.id}, ${dest.id}) ORDER BY id FOR UPDATE`;
      const from = locked.find((a) => a.id === me.id)!;
      const to = locked.find((a) => a.id === dest.id)!;
      if (from.status !== 'active') throw new BankError('Account unavailable');
      if (to.status !== 'active') throw new BankError('Destination account not found');
      if (Number(from.balance) < amount) throw new BankError('Insufficient funds');
      await tx`UPDATE accounts SET balance = balance - ${amount} WHERE id = ${from.id}`;
      await tx`UPDATE accounts SET balance = balance + ${amount} WHERE id = ${to.id}`;
      await tx`INSERT INTO transactions (from_account, to_account, amount, type) VALUES (${from.id}, ${to.id}, ${amount}, 'transfer')`;
    });
  } catch (err) {
    return fail(err);
  }
  revalidatePath('/dashboard');
  return { ok: `Sent ${fcfa(amount)} to ${toNumber}` };
}

export async function requestLoan(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const amount = parseAmount(data.get('amount'));
  const reason = String(data.get('reason') ?? '').trim().slice(0, 500);
  if (!amount || amount > 1_000_000) return { error: 'Amount must be between 1 and 1 000 000' };
  if (!reason) return { error: 'Please give a reason for the loan.' };
  await sql`INSERT INTO loans (user_id, amount, reason) VALUES (${user.id}, ${amount}, ${reason})`;
  revalidatePath('/loans');
  return { ok: 'Loan request sent. An administrator will review it.' };
}
