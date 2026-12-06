// Creates the database tables and, if the database is empty, loads demo data.
// Runs automatically before every build (see "build" in package.json).
//
//   node scripts/setup-db.mjs           create tables + demo data if empty
//   node scripts/setup-db.mjs --reset   DELETE everything and start again
//
// Demo accounts (password for all: "password"):
//   admin@minibank.test   administrator
//   alice@minibank.test   customer
//   bob@minibank.test     customer

import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import postgres from 'postgres';
import bcrypt from 'bcryptjs';

const here = dirname(fileURLToPath(import.meta.url));

// Local development: read .env.local if the variable is not already set.
const envFile = join(here, '..', '.env.local');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

// Vercel's Neon integration may name the variable DATABASE_URL, POSTGRES_URL or STORAGE_URL.
const url =
  process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL ||
  process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL ||
  process.env.STORAGE_URL_UNPOOLED || process.env.STORAGE_URL;
if (!url) {
  console.error('\n✖ No database connected.\n  On Vercel: open your project → Storage → create a Neon (Postgres) database and connect it, then redeploy.\n  Locally: put DATABASE_URL=postgres://... in .env.local\n');
  process.exit(1);
}

const local = /localhost|127\.0\.0\.1/.test(url);
const sql = postgres(url, { ssl: local ? false : 'require', max: 1, onnotice: () => {} });

try {
  if (process.argv.includes('--reset')) {
    console.log('Dropping all tables…');
    await sql.unsafe('DROP TABLE IF EXISTS rate_limits, loans, transactions, accounts, users CASCADE');
  }
  await sql.unsafe(readFileSync(join(here, 'schema.sql'), 'utf8'));
  console.log('✔ Tables ready');

  const [{ count }] = await sql`SELECT COUNT(*)::int AS count FROM users`;
  if (count === 0) {
    await seed();
    console.log('✔ Demo data loaded');
  } else {
    console.log(`✔ Database already has ${count} users, demo data not reloaded`);
  }
} catch (err) {
  console.error('✖ Database setup failed:', err.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}

async function seed() {
  const hash = await bcrypt.hash('password', 10);
  const daysAgo = (d, h = 0) => new Date(Date.now() - d * 86400000 - h * 3600000);

  await sql.begin(async (tx) => {
    const user = async (name, email, role, number, balance) => {
      const [u] = await tx`INSERT INTO users (name, email, password, role, created_at)
        VALUES (${name}, ${email}, ${hash}, ${role}, ${daysAgo(30)}) RETURNING id`;
      const [a] = await tx`INSERT INTO accounts (user_id, account_number, balance, created_at)
        VALUES (${u.id}, ${number}, ${balance}, ${daysAgo(30)}) RETURNING id`;
      return { user: u.id, account: a.id };
    };

    await user('Bank Admin', 'admin@minibank.test', 'admin', 'CM10000001', 0);
    const alice = await user('Alice Ngono', 'alice@minibank.test', 'customer', 'CM20000002', 185000);
    const bob = await user('Bob Etame', 'bob@minibank.test', 'customer', 'CM30000003', 62500);

    // History that adds up to the balances above.
    const t = (from, to, amount, type, when) =>
      tx`INSERT INTO transactions (from_account, to_account, amount, type, created_at) VALUES (${from}, ${to}, ${amount}, ${type}, ${when})`;
    await t(null, alice.account, 200000, 'deposit', daysAgo(20, 3));
    await t(null, bob.account, 50000, 'deposit', daysAgo(18, 5));
    await t(alice.account, null, 20000, 'withdraw', daysAgo(12, 2));
    await t(alice.account, bob.account, 25000, 'transfer', daysAgo(6, 7));
    await t(null, alice.account, 30000, 'deposit', daysAgo(3, 1));
    await t(bob.account, null, 12500, 'withdraw', daysAgo(1, 4));

    await tx`INSERT INTO loans (user_id, amount, reason, created_at)
      VALUES (${bob.user}, 150000, 'Buy stock for my shop', ${daysAgo(0, 5)})`;
  });
}
