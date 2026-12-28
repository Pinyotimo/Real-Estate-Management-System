# Oasis Property Management

Oasis is a property platform for Kenya. Tenants find homes and keep track of rent,
deposits and repairs. Landlords and agents list homes, confirm payments and follow
repairs. Admins approve landlords and agents before their listings go live.

React + Vite frontend (`client/`), Express + MongoDB API (`server/`). Money is in KES.

## What's in it

| Who | What they can do |
| --- | --- |
| **House hunters** (guests or tenants) | Search by area, budget and bedrooms, filter in a drawer, sort, save homes (kept on the account once signed in), see the move-in cost (rent + deposit + service charge) and request a viewing |
| **Tenants** | See their rent balance, next due date, deposit held vs required and a monthly statement; record an M-Pesa payment with its code; report repairs with priority and access notes and follow progress; confirm a fix or reopen it; manage viewings |
| **Landlords & agents** | Sign up, complete onboarding (agents add their EARB number), then once approved: list homes, add tenants, confirm or reject tenant payments, record cash/bank payments, see arrears and deposits per unit, update repairs (schedule, fundi, cost, notes) and confirm or decline viewings |
| **Admins** | Approve or send back landlord and agent applications, manage users, read the audit log |

Everyone gets in-app notifications (viewing requests, payments to confirm, repair updates, approvals).

### Rent ledger

Balances aren't stored. For each lease the API works out monthly rent charges from the
start date and billing day, subtracts **confirmed** rent payments (oldest month first)
and reports the balance, a per-month statement, the next due date and the deposit held
(`server/utils/ledger.js`). Correcting a payment or a lease shows up immediately.

### Payments and M-Pesa

Live payment collection is **not** wired up yet. Today:

1. The tenant pays the landlord's Paybill or Till as usual.
2. They enter the amount and the 10-character M-Pesa code in Oasis. It's saved as *pending*.
3. The landlord or agent checks it against their statement and confirms it. Only then does it count.

**Next step (needs your Daraja credentials):** add M-Pesa STK Push so tenants get the prompt
on their phone, plus a C2B confirmation URL that matches Paybill payments to leases
automatically. The `Payment` model already has `reference`, `status` and `paymentMethod`
for this. Keep Daraja keys in `server/.env`, never in the repo.

### Roles and security

- People can sign up as **tenant**, **landlord** or **agent**. The API ignores any other role, so nobody can make themselves admin.
- Landlords and agents can't list homes or add tenants until an admin approves them (`requireApproved` middleware). Accounts created before onboarding existed count as approved.
- Tenants can only record payments and report repairs on their own lease. Landlords see the properties they own; agents see the ones they manage.
- Suspended users and tokens revoked by "force logout" are refused.
- Public listing responses don't include tenant names, phone numbers or arrears.

## Themes

A theme picker in the top bar: **Oasis** (teal and sand, default), Savanna, Daylight, Midnight,
Terracotta, Forest, Plum and Graphite, each with light, dark and system modes. UI is built with
shadcn/ui components, lucide-react icons and Tailwind CSS v4, and is laid out for phones first.

## Run it locally

Requirements: Node.js 20+, MongoDB (local or Atlas).

```bash
# 1. API
cd server
cp .env.example .env      # set MONGO_URI and JWT_SECRET
npm install
npm run seed              # demo data (wipes users, listings, leases, payments, repairs, viewings)
npm run dev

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
| Tenant with a lease, arrears and repairs | tenant@oasis.test |
| House hunter with saved homes and viewings | hunter@oasis.test |

### Smoke test

With the API running on a freshly seeded database:

```bash
cd server && npm run smoke
```

It walks through sign-up, onboarding approval, listing, adding a tenant, M-Pesa code
payment and confirmation, deposits, the repair workflow, viewings and the security checks.

## Environment variables (`server/.env`)

| Name | Purpose |
| --- | --- |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret for signing sign-in tokens (required in production) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Photo and video uploads |
| `PORT` | API port, default 5000 |

## API overview

| Area | Endpoints |
| --- | --- |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET/PUT /api/auth/me` |
| Listings | `GET /api/properties` (keyword, county, estate, price, bedrooms, amenities, `sort`, `available`), `GET /api/properties/:id`, `POST/PUT/DELETE` for managers |
| Saved homes | `GET/PUT /api/users/me/saved`, `POST/DELETE /api/users/me/saved/:propertyId` |
| Viewings | `POST /api/viewings`, `GET /api/viewings/mine`, `GET /api/viewings/manage`, `PUT /api/viewings/:id` |
| Rent | `GET /api/rent/my`, `GET /api/rent/manage`, `POST /api/rent/payments`, `PUT /api/rent/payments/:id/review`, `PUT /api/rent/leases/:id` |
| Repairs | `POST /api/repairs`, `GET /api/repairs/mine`, `GET /api/repairs/manage`, `PUT /api/repairs/:id`, `POST /api/repairs/:id/comments`, `PUT /api/repairs/:id/confirm` |
| Onboarding | `GET/PUT /api/onboarding/me`, `GET /api/admin/onboarding`, `PUT /api/admin/onboarding/:id` |
| Leases | `GET/POST /api/assignments`, `PUT /api/assignments/:id/activate`, `PUT /api/assignments/:id/terminate` |
