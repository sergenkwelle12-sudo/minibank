# MiniBank – Next.js version (runs on Vercel)

The MiniBank school project, rebuilt from PHP + MySQL to **Next.js + PostgreSQL**
so it can be hosted for free on **Vercel**. Same pages, same navy-and-gold design,
same rules. Demo money only.

| PHP version | This version |
|---|---|
| `pages/login.html`, `register.html` | `app/login`, `app/register` |
| `pages/dashboard.php` | `app/dashboard` |
| `pages/loans.php` | `app/loans` |
| `pages/admin.php`, `admin_loans.php` | `app/admin`, `app/admin/loans` |
| `api/*.php` + `js/app.js` (alert + reload) | `app/actions/*.ts` (message under the form) |
| `config/db.php` (MySQL) | `lib/db.ts` (PostgreSQL) + `scripts/schema.sql` |
| `css/style.css` | `app/globals.css` (same styles) |

## Fixed while porting

- **Withdraw always said "Insufficient funds".** `if (!$acc['balance'] < $amount)` compared
  `false < amount`. It now checks `balance < amount`.
- **Two transfers at the same moment could block each other.** Both accounts are now locked
  in a fixed order inside one database transaction (blocked accounts still can't send or receive).
- **The database structure was not in the repository.** It is now in `scripts/schema.sql`,
  and balances can never go below zero (database check).
- `api/history.php` was empty; history is shown on the dashboard as before.
- There was no way to create an admin. A demo admin is created automatically (below).
- Login and sign-up are rate-limited, and sessions expire after 8 hours.

## Put it online (Vercel)

1. Push this folder to a GitHub repository.
2. On Vercel: **Add New → Project** → import the repository → **Deploy**
   (the first build fails with "No database connected" – that's expected).
3. Project → **Storage → Create Database → Neon** → Free → connect it to the project.
4. **Deployments → ⋯ → Redeploy.** The build creates the tables and the demo data.

## Demo accounts (password: `password`)

| Email | Role | Account |
|---|---|---|
| admin@minibank.test | administrator | – |
| alice@minibank.test | customer | CM20000002 (185 000 FCFA) |
| bob@minibank.test | customer | CM30000003 (62 500 FCFA, has a pending loan) |

## Run it on a laptop

Needs Node.js 20+ and a PostgreSQL database (local, or the Neon one from Vercel).

```bash
npm install
copy .env.example .env.local   # put your DATABASE_URL in it
npm run db:setup               # tables + demo data
npm run dev                    # http://localhost:3000
```

`npm run db:reset` deletes everything and reloads the demo data.
