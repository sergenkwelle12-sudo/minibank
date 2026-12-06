'use server';
import bcrypt from 'bcryptjs';
import { randomInt } from 'node:crypto';
import { redirect } from 'next/navigation';
import { sql } from '@/lib/db';
import { startSession, endSession } from '@/lib/auth';
import { allow } from '@/lib/rate-limit';
import type { FormState } from '@/components/ActionForm';

const str = (d: FormData, k: string) => String(d.get(k) ?? '').trim();

export async function login(_: FormState, data: FormData): Promise<FormState> {
  if (!(await allow('login', 8, 60))) return { error: 'Too many attempts. Please wait a minute.' };
  const [user] = await sql<{ id: number; password: string; role: string }[]>`
    SELECT id, password, role FROM users WHERE email = ${str(data, 'email').toLowerCase()}`;
  if (!user || !(await bcrypt.compare(String(data.get('password') ?? ''), user.password))) {
    return { error: 'Wrong email or password' };
  }
  await startSession(user.id);
  redirect(user.role === 'admin' ? '/admin' : '/dashboard');
}

export async function register(_: FormState, data: FormData): Promise<FormState> {
  if (!(await allow('register', 5, 60))) return { error: 'Too many attempts. Please wait a minute.' };
  const name = str(data, 'name');
  const email = str(data, 'email').toLowerCase();
  const pass = String(data.get('password') ?? '');

  if (!name || name.length > 100) return { error: 'Please enter your full name.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Please enter a valid email address.' };
  if (pass.length < 6) return { error: 'The password must have at least 6 characters.' };

  const [taken] = await sql`SELECT id FROM users WHERE email = ${email}`;
  if (taken) return { error: 'Email already used' };

  const hash = await bcrypt.hash(pass, 10);
  await sql.begin(async (tx) => {
    const [u] = await tx<{ id: number }[]>`INSERT INTO users (name, email, password) VALUES (${name}, ${email}, ${hash}) RETURNING id`;
    // Account numbers look like CM12345678; try again in the rare case of a clash.
    for (let i = 0; i < 5; i++) {
      const number = 'CM' + randomInt(10000000, 99999999);
      const [clash] = await tx`SELECT 1 FROM accounts WHERE account_number = ${number}`;
      if (!clash) {
        await tx`INSERT INTO accounts (user_id, account_number) VALUES (${u!.id}, ${number})`;
        return;
      }
    }
    throw new Error('Could not create an account number');
  });
  redirect('/login?registered=1');
}

export async function logout() {
  await endSession();
  redirect('/login');
}
