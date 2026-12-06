import 'server-only';
import postgres from 'postgres';

// Vercel's Neon integration may name the variable DATABASE_URL, POSTGRES_URL or STORAGE_URL.
const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.STORAGE_URL || '';
const local = /localhost|127\.0\.0\.1/.test(url);

declare global {
  // eslint-disable-next-line no-var
  var __minibankSql: ReturnType<typeof postgres> | undefined;
}

/** Shared Postgres connection. `prepare: false` keeps it compatible with Neon's pooled URL. */
export const sql =
  globalThis.__minibankSql ??
  postgres(url, {
    ssl: local ? false : 'require',
    prepare: false,
    max: 5,
    idle_timeout: 20,
    onnotice: () => {},
  });

if (process.env.NODE_ENV !== 'production') globalThis.__minibankSql = sql;
