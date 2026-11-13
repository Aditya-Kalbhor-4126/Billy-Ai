# Billy AI backend

## Requirements

- Node.js 20 or newer
- A Supabase project with PostgreSQL and Supabase Auth enabled
- The project's database connection string and Supabase project URL/anon key

## Configure Supabase

1. Open the Supabase SQL Editor for your project.
2. Run `supabase/migrations/001_initial_schema.sql`.
3. Run `supabase/migrations/002_expand_shop_catalogue.sql` to add the expanded starter catalogue to existing shops and future registrations.
4. Keep Row Level Security enabled on the application tables. The migrations create the owner-scoped policies and the atomic `create_bill` RPC.
5. Configure the Auth email-confirmation behavior to match your shop's registration flow. When confirmation is enabled, users confirm their email and then log in; shop creation is completed from their saved registration metadata.

New shops receive the existing catalogue entries and prices plus the expanded grocery, household, personal-care, stationery, and pooja catalogue. Newly added products start with zero price and stock; set their actual prices and stock in Product Management before billing them. Duplicate items in the supplied lists (including Butter, Garbage Bags, Agarbatti, and Camphor/Kapoor) are added only once. The existing generic Soap entry is retained instead of adding a duplicate Bathing Soap entry.

## Configure and run

From this directory, copy `.env.example` to `.env` and set:

- `SESSION_SECRET`: a long, random value used to sign the HttpOnly session cookie.
- `SUPABASE_URL` and `SUPABASE_ANON_KEY`: project API values. The anon key is used only by the backend client; no service-role key is needed.
- `SUPABASE_DB_URL`: the Supabase PostgreSQL connection string used by the server-side session store. Use TLS and keep this password out of source control.
- `FRONTEND_ORIGIN`: the origin where this Express app is served.

Then run:

```powershell
npm install
npm start
```

Open `http://localhost:3000`. The Express app serves the existing dashboard and same-origin `/api` endpoints. For deployment, use HTTPS and set `NODE_ENV=production` so session cookies are marked secure. Do not serve the dashboard directly from `file://` when using the API.

All data requests use the signed-in user's Supabase access token, so RLS applies to shops, products, customers, bills, and bill items. Bill totals, tax, invoice numbers, stock checks, deductions, and item price/name snapshots are handled by the database RPC in one transaction.