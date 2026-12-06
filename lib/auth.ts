import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createHash } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import { sql } from './db';

export type User = { id: number; name: string; email: string; role: 'customer' | 'admin' };

const COOKIE = 'minibank_session';

function secret(): Uint8Array {
  // AUTH_SECRET is optional: without it a secret is derived from the (private) database URL.
  const base = process.env.AUTH_SECRET || createHash('sha256')
    .update('minibank:' + (process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.STORAGE_URL || 'dev'))
    .digest('hex');
  return new TextEncoder().encode(base);
}

export async function startSession(userId: number) {
  const token = await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('8h') // a bank logs you out after a working day
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 8,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/** The signed-in user, or null. Cached for the duration of one request. */
export const currentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const [user] = await sql<User[]>`SELECT id, name, email, role FROM users WHERE id = ${Number(payload.uid)}`;
    return user ?? null;
  } catch {
    return null;
  }
});

export async function requireUser(): Promise<User> {
  const user = await currentUser();
  if (!user) redirect('/login');
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (user.role !== 'admin') redirect('/dashboard');
  return user;
}
