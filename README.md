# SolarAgent Pro

A Next.js application for renewable-energy equipment, customer system estimates, project orders, installation operations, and administration in Bangladesh. The UI uses navy, blue, and gold with compact, responsive layouts.

The browser and API run together. There is no separate frontend server, backend server, or Vite dependency.

## Run locally

Use Node.js 22 or newer and npm 10 or newer.

```sh
npm ci
cp .env.example .env
```

If `.env` already exists, retain it. Configure `DATABASE_URL` and a random `JWT_SECRET` of at least 32 characters. Then run:

```sh
npm run db:setup
npm run db:check
npm run dev
```

Open http://localhost:3000. API requests use `/api` on the same origin. Database connectivity is exposed at `/api/health` and `/health`.

`db:setup` applies schema changes without seeding demo accounts. The migration bootstraps the checked-in initial schema on an empty database and applies additive compatibility changes to existing installations. It uses a transaction and an advisory lock. Back up existing production databases before applying schema changes.

For optional development catalog/demo fixtures, run `npm run seed`. This includes documented demo credentials and is blocked when `NODE_ENV=production`; do not use demo accounts on a public installation. `npm run seed:marketplace` seeds equipment data separately.

## Pages and workspaces

Equipment categories are part of `/equipments`; `/categories` redirects to that page.

| Account | Dashboard |
| --- | --- |
| Customer | `/customer` |
| Administrator | `/admin/dashboard` |
| Technician | `/technician` |
| Supplier | `/supplier` |

Login sends each role to its own workspace. Technicians can update their assigned installations and view payment records. Suppliers can review their company’s catalog and purchase orders, and dispatch approved orders. Supplier access requires a unique whole-email match in the company contact information; unlinked accounts receive no other company’s data.

API examples: `/api/products`, `/api/auth/login`, `/api/technician/dashboard`, and `/api/supplier/dashboard`. Payment callbacks also use `/api/payments/...`.

## Configuration

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string. Hosted connections retain certificate/hostname verification. |
| `JWT_SECRET` | Private signing key, at least 32 random characters. Changing it invalidates sessions. |
| `APP_URL` | Application origin. Use `http://localhost:3000` locally and your public HTTPS origin when deployed. |
| `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD` | Payment provider credentials. |
| `SSLCOMMERZ_IS_SANDBOX` | Select provider sandbox or live service. |
| `PAYMENT_SIMULATOR_ENABLED` | Explicit opt-in to a local payment simulator; production rejects simulated validation. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Transactional email and password recovery delivery. Use a verified sender. |
| `PUBLIC_API_URL`, `FRONTEND_URL` | Optional callback origin overrides; normally `APP_URL` is sufficient. |

Keep `.env` private. Never put database credentials, signing keys, or payment credentials in a `NEXT_PUBLIC_` variable.

## Verification

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm audit
npm run db:check
```

Tests use Node's test runner through `tsx`; they do not need a live database. The access regression test discovers protected routes recursively and checks that unauthenticated requests are rejected.

An explicit integration check creates disposable customers and an order against the configured database, checks the customer workflows and password-reset/session behavior, then cleans up its records:

```sh
npx tsx scripts/check-flows.ts
```

Run that integration check against a development/staging database. It does not charge a payment card or send a recovery email when the email provider is absent.

For production:

```sh
npm ci
npm run build
npm start
```

Set environment variables on the deployment platform and apply migrations separately. Builds do not mutate the database. Existing sessions created before the credential-version security update must sign in again.

## Application structure

- `app/`: Next.js layout, page routing, and Route Handlers.
- `src/screens/`, `src/components/`, `src/styles.css`: application UI.
- `src/api.ts`, `src/routes/`: API composition and domain handlers.
- `src/lib/router.ts`: compatibility dispatcher hosted inside the Next.js API handler; it does not run a standalone server.
- `src/db/`: Drizzle schema, PostgreSQL pool, migrations, checks, and optional fixtures.
- `src/services/`: calculations, weather, payments, email, and support assistance.

Customer accounts, catalog, project requests, orders, inventory movements, assignments, payments, notifications, support submissions, and password-reset tokens use PostgreSQL. Some older operations/recommendation modules remain prototypes or use `src/store.ts`; they are restricted to administrators. Their persistence and provider integrations are not covered by the customer-flow verification. See [implementation status and review limits](docs/IMPLEMENTATION_STATUS.md).

The original product specification remains in the repository's DOCX document. Engineering estimates remain preliminary and require site verification.

### Technician and supplier logins

- Under **Admin → Technicians**, **Register Technician** creates both the profile and its login. Set a password of at least 12 characters. For an older profile without a login, use **Edit** to set its initial password; for linked accounts, leaving the password empty keeps the current password.
- Under **Admin → Suppliers**, **Add supplier** creates a supplier login and links it to a new or existing company. A company already linked to a supplier cannot be assigned another login through this form.
- These accounts use the regular login page with their email and password; the stored account role opens the appropriate dashboard automatically.

### Supplier publishing and contact enquiries

- Suppliers can use **Add equipment** or **Add project** to submit a listing. Project submissions represent complete system packages in the equipment catalog. **My submissions** shows pending, approved, and rejected listings with admin feedback.
- **Admin → Supplier approvals** publishes accepted listings to **Equipments**. Rejected and pending submissions stay outside the public catalog. Each submission can be reviewed once.
- **Admin → Enquiries** displays Contact us messages, contact details, location, and follow-up status. Existing contact enquiries stored as website leads and enquiry audit entries are included.
- `npm run migrate` installs the new `supplier_submissions` table through `drizzle/supplier_submissions.sql`; this additive migration has been applied to the configured database.
- `node --import tsx scripts/check-supplier-publishing.ts` verifies publishing, role and ownership restrictions, enquiry persistence, and inbox updates against the configured database. Verification fixtures and changes are rolled back.

### Existing works and technician project workflow

- **Admin → Existing works** controls the About us showcase. Add or edit title, image URL, location, system type, capacity, completion date, description, and display position. Save drafts, publish, or unpublish without editing website code.
- In **Admin → Orders**, **Manage project** assigns an available technician and schedule. All assignment APIs enforce one active project per technician, regardless of date. Technicians without a login, inactive technicians, and technicians on leave cannot be assigned.
- **Admin → Technicians** separates available, busy, on-leave, and unavailable technicians. A technician remains busy until their active project is completed or cancelled.
- The technician portal separates active, completed, and cancelled projects. Start the installation, then confirm completion with a written report. Completion stores the report, releases availability, and records commission once.
- After completion, the owning customer can submit one rating and written review under **Orders**. The customer, assigned technician, and admin can read the project’s completion report and review; the rating updates the technician’s aggregate rating.
- `npm run migrate` installs `drizzle/works_technician_feedback.sql`. The additive migration has been applied to the configured database. `node --import tsx scripts/check-technician-workflow.ts` checks the workflow against the database and rolls back all verification records.

### Compact customer planner

The customer navbar opens Plan, Orders, Packages, Support, and Profile without losing the in-progress plan. Planning now has three steps: **Site & weather**, **Energy needs**, and **System & checkout**. Equipment choices and detailed costs are expandable in the final step, alongside consent and payment. Changing planning inputs clears the old estimate and consent so the customer recalculates before ordering. Live weather failures do not block the regional planning estimate.

Planner navigation validates missing fields when clicked and focuses the field that needs attention. Customers select appliances explicitly; failed catalog requests have a retry action, and custom appliances remain available. Customer details refresh from the signed-in account before the planner opens. Retrying a failed payment session reuses its existing order. `node --import tsx scripts/check-customer-plan.ts` verifies calculation and order creation against the configured database in a rolled-back transaction.
