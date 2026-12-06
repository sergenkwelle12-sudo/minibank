import 'server-only';
import { headers } from 'next/headers';
import { sql } from './db';

/** Returns false when `key` was used more than `max` times in the last `seconds`. */
export async function allow(name: string, max: number, seconds: number, extra = ''): Promise<boolean> {
  const h = await headers();
  const ip = (h.get('x-forwarded-for') ?? '').split(',')[0]?.trim() || 'local';
  const key = `${name}:${ip}:${extra}`;
  const since = new Date(Date.now() - seconds * 1000);
  const [{ count }] = await sql`SELECT COUNT(*)::int AS count FROM rate_limits WHERE key = ${key} AND created_at > ${since}`;
  if (count >= max) return false;
  await sql`INSERT INTO rate_limits (key) VALUES (${key})`;
  // Housekeeping: forget old entries now and then.
  if (Math.random() < 0.05) await sql`DELETE FROM rate_limits WHERE created_at < NOW() - INTERVAL '1 day'`;
  return true;
}
