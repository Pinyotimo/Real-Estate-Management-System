# Oasis Property Management

Oasis is a property platform for Kenya. Tenants find homes and keep track of rent,
deposits and repairs. Landlords and agents list homes, confirm payments and follow
repairs. Admins approve landlords and agents before their listings go live.

React + Vite frontend (`client/`), Express + MongoDB API (`server/`). Money is in KES.

## What's in it

| Who | What they can do |
| --- | --- |
| **House hunters** (guests or tenants) | Search by area, budget and bedrooms, filter in a drawer, sort, save homes (kept on the account once signed in), see the move-in cost (rent + deposit + service charge) and request a viewing |
| **House hunters** on the map | Switch the search to a map of pins with prices; each home's page shows its approximate area until a viewing is booked |
| **Tenants** | A **Getting started** checklist (viewing, lease, house rules, deposit, first rent, move-in checklist); rent balance, next due date, deposit held vs required and a monthly statement; **pay by card through a Paystack test checkout** or record an M-Pesa payment with its code; download the statement (CSV) and house rules (PDF); report repairs and follow progress; agree or dispute the deposit refund at move-out; add confirmed viewings to their calendar (.ics) |
| **Landlords & agents** | Sign up, complete onboarding (agents add their EARB number), then once approved: list homes, add tenants, confirm or reject tenant payments, record cash/bank payments, see arrears and deposits per household, charts of rent collected, occupancy and arrears, export the rent roll, payments and repairs to CSV, settle deposits at move-out (deductions, tenant agrees, refund recorded), update repairs and confirm or decline viewings |
| **Admins** | Approve or send back landlord and agent applications, check changes to payout details, review listing reports and hide listings, manage users and roles, sign everyone out, read the audit trail |

Everyone gets in-app notifications (viewing requests, payments to confirm, repair updates, approvals).

### Rent ledger

Balances aren't stored. For each lease the API works out monthly rent charges from the
start date and billing day, subtracts **confirmed** rent payments (oldest month first)
and reports the balance, a per-month statement, the next due date and the deposit held
(`server/utils/ledger.js`). Correcting a payment or a lease shows up immediately.

### Payments: Paystack (test mode) and M-Pesa

Live payment collection is **not** wired up yet. Two ways work today:

- **Paystack.** The tenant taps *Pay now*. Two modes:
  - **Test mode**, when the API has `PAYSTACK_SECRET_KEY=sk_test_…` (and `CLIENT_URL` set to the web
    app's address): the tenant goes to Paystack's real test checkout (card or M-Pesa test numbers),
    comes back to *Rent & deposit*, and the API asks Paystack for the result before recording a
    confirmed payment (`gateway: "paystack_test"`). Amount and currency must match the checkout.
    A signed webhook at `POST /api/rent/paystack/webhook` records it too if the tenant closes the
    page early; either way it's recorded once. No real money moves.
  - **Simulation**, with no key: a built-in screen where you choose success or decline.
  A live key (`sk_live_…`) is refused on purpose until live payments are reviewed. The secret key
  stays on the server; the web app needs no Paystack key.
- **M-Pesa code.** The tenant pays the landlord's Paybill or Till, enters the amount and the
  10-character code, it's saved as *pending*, and the landlord or agent confirms it.

### Deposits at move-out

The landlord or agent proposes a settlement: move-out date and itemised deductions (they can't
exceed the deposit held). The tenant agrees or disputes it with a note. Once agreed, the manager
records the refund (M-Pesa, bank or cash), which ends the lease and lists the unit as vacant.
Every step notifies the other side and is kept on the lease.

### Legitimacy and fraud

- **Verified listers**: a Verified badge only shows for landlords and agents an admin approved.
- **Checked payment details**: tenants see "Pay to" details only from an approved profile.
  When a landlord changes their Paybill, Till or bank, the change waits for an admin check
  and the old details stay in use until then (the classic "we changed our Paybill" scam).
- **Report a listing**: reasons include "asked for money before a viewing". Admins review
  reports and can hide a listing, which removes it from search and its page.
- Safety tips on every listing and a **/safety** page; "never pay before you view" in the footer.
- **Audit trail** in the database for approvals, payout changes, reports, Paystack payments,
  suspensions, role changes and sign-everyone-out.
- **Sign-in rate limit**: 10 wrong passwords per email and IP per 15 minutes (successful
  sign-ins don't count). The limiter is in memory, so use a shared store if you run several servers.

**Next step (needs your Daraja credentials):** add M-Pesa STK Push so tenants get the prompt
on their phone, plus a C2B confirmation URL that matches Paybill payments to leases
automatically. The `Payment` model already has `reference`, `status` and `paymentMethod`
for this. Keep Daraja keys in `server/.env`, never in the repo.

### Roles and security

- People can sign up as **tenant**, **landlord** or **agent**. The API ignores any other role, so nobody can make themselves admin.
- Landlords and agents can't list homes or add tenants until an admin approves them (`requireApproved` middleware). Accounts created before onboarding existed count as approved.
- Tenants can only record payments and report repairs on their own lease. Landlords see the properties they own; agents see the ones they manage.
- Suspended users and tokens revoked by "sign everyone out" are refused. Admins can't change their own role, suspend or delete themselves.
- Public listing responses don't include tenant names, phone numbers or arrears.

## Themes

Navigation is a top bar on laptops and a bottom tab bar on phones (no sidebar). The landing page at
`/landing` has animated graphics and respects the system "reduce motion" setting.

A theme picker in the top bar: **Oasis** (teal and sand, default), Savanna (gold), Daylight (blue)
and Graphite (neutral), each with light, dark and system modes. UI is built with
shadcn/ui components, lucide-react icons and Tailwind CSS v4, and is laid out for phones first.

## Run it locally

Requirements: Node.js 20+, MongoDB (local or Atlas).

```bash
# 1. API
cd server
cp .env.example .env      # set MONGO_URI and JWT_SECRET
npm install
npm run seed              # demo data (wipes users, listings, leases, payments, repairs, viewings)
DEMO_MODE=true npm run dev   # DEMO_MODE shows one-tap demo sign-in on the login page

# 2. Web app (new terminal)
cd client
npm install
npm run dev               # http://localhost:5173
```

Set `VITE_API_URL` in `client/.env` if the API isn't on `http://localhost:5000`.

### Demo accounts (after `npm run seed`)

All use the password `password123`. Change or remove them before going live.

| Account | Email |
| --- | --- |
| Admin | admin@oasis.test |
| Landlord (approved) | landlord@oasis.test |
| Agent (approved) | agent@oasis.test |
| Landlord waiting for approval | newlandlord@oasis.test |
| Agent waiting for approval | newagent@oasis.test |
| Second landlord, payout change waiting for a check | landlord2@oasis.test |
| Tenant with a lease, arrears and repairs | tenant@oasis.test |
| Tenant moving out, deposit refund to agree | joyce@oasis.test |
| New tenant, halfway through the move-in steps | samuel@oasis.test |
| House hunter with saved homes, viewings and a listing report | hunter@oasis.test |

With `DEMO_MODE=true` the login page also shows buttons for tenant, house hunter, landlord,
agent, new landlord and admin. **Never set `DEMO_MODE` in production**: anyone could sign in
as the demo admin.

### Smoke test

With the API running on a freshly seeded database:

```bash
cd server && npm run smoke
```

It runs 59 checks: sign-up, onboarding approval, listing, adding a tenant, M-Pesa code
payment and confirmation, deposits, the repair workflow, viewings, security checks, demo
sign-in, Paystack test checkouts, move-in steps, deposit settlement and refund, listing
reports and hiding, payout change checks, admin audit trail and the sign-in rate limit.
Run `npm run seed` again before each run.

## Deploying (Vercel web app + Render API)

`client/vercel.json` sends every page address to the app, so links like `/login` or Paystack's
return to `/tenant-dashboard` don't show Vercel's 404 page.

1. **Vercel** (Project > Settings > Environment Variables): `VITE_API_URL` = the API's plain address,
   e.g. `https://your-api.onrender.com` (no `/api`, no Markdown brackets). Redeploy after changing it.
2. **Render** (service > Environment): `MONGO_URI`, `JWT_SECRET`, `PAYSTACK_SECRET_KEY` (test key),
   `CLIENT_URL` (the Vercel address), and for a demo or test site only `DEMO_MODE=true`.
   Make sure the service deploys the latest `main`. In Paystack, set the test webhook URL to
   `https://<your-api>/api/rent/paystack/webhook`.
3. **Demo data**: seeding a hosted database deletes what's in it, so it asks for `--yes`:
   `cd server && MONGO_URI="<your Atlas URI>" npm run seed -- --yes` (run it from your computer,
   or from Render's Shell). Or, on Render, set `SEED_DEMO=true` and redeploy: the API loads the
   demo data once on start-up, using its own connection, and records a marker in the `oasis_meta`
   collection so it won't seed again on later restarts. Turn `SEED_DEMO` off afterwards.

## Environment variables (`server/.env`)

| Name | Purpose |
| --- | --- |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret for signing sign-in tokens (required in production) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Photo and video uploads |
| `PORT` | API port, default 5000 |
| `DEMO_MODE` | `true` turns on one-tap demo sign-in. Local and test only |
| `SEED_DEMO` | `true` loads the demo data once on start-up (deletes existing data first). Test sites only; turn off after |
| `PAYSTACK_SECRET_KEY` | Paystack **test** secret key (`sk_test_…`). Empty = simulation |
| `CLIENT_URL` | Web app address Paystack returns tenants to, e.g. `https://your-app.vercel.app` |

## API overview

| Area | Endpoints |
| --- | --- |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET/PUT /api/auth/me` |
| Listings | `GET /api/properties` (keyword, county, estate, price, bedrooms, amenities, `sort`, `available`), `GET /api/properties/:id`, `POST/PUT/DELETE` for managers |
| Saved homes | `GET/PUT /api/users/me/saved`, `POST/DELETE /api/users/me/saved/:propertyId` |
| Viewings | `POST /api/viewings`, `GET /api/viewings/mine`, `GET /api/viewings/manage`, `PUT /api/viewings/:id` |
| Rent | `GET /api/rent/my`, `GET /api/rent/manage` (with 6-month history, occupancy, arrears), `POST /api/rent/payments`, `PUT /api/rent/payments/:id/review`, `PUT /api/rent/leases/:id` |
| Paystack (test) | `POST /api/rent/paystack/initialize`, `POST /api/rent/paystack/verify`, `POST /api/rent/paystack/webhook` (signed by Paystack) |
| Move-in and deposits | `PUT /api/rent/leases/:id/move-in`, `PUT /api/rent/leases/:id/settlement`, `PUT /api/rent/leases/:id/settlement/respond`, `PUT /api/rent/leases/:id/settlement/refund` |
| Reports | `POST /api/reports`, `GET /api/admin/reports`, `PUT /api/admin/reports/:id` |
| Demo | `GET /api/auth/demo`, `POST /api/auth/demo` (only with `DEMO_MODE=true`) |
| Repairs | `POST /api/repairs`, `GET /api/repairs/mine`, `GET /api/repairs/manage`, `PUT /api/repairs/:id`, `POST /api/repairs/:id/comments`, `PUT /api/repairs/:id/confirm` |
| Onboarding | `GET/PUT /api/onboarding/me`, `GET /api/admin/onboarding` (`?status=payout` for payout changes), `PUT /api/admin/onboarding/:id`, `PUT /api/admin/onboarding/:id/payout` |
| Leases | `GET/POST /api/assignments`, `PUT /api/assignments/:id/activate`, `PUT /api/assignments/:id/terminate` |
