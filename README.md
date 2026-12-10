# Kirana Udhaar Ledger

A shop ledger for customer credit, payments, and UPI reminders. Next.js serves the interface and the JSON API. API Route Handlers live in `src/app/api`. Mongoose manages the MongoDB connection, and the API uses bcrypt password hashes and JWT sessions in HTTP-only cookies. Each account only sees its own ledger.

## Run locally

Use Node.js 22 or later, npm, and a running MongoDB instance. MongoDB 8 can be started locally with Docker:

```sh
docker run -d --name kirana-mongo -p 127.0.0.1:27017:27017 -v kirana-data:/data/db mongo:8.0
npm ci
```

Create an ignored `.env.local` with the following keys. Generate the JWT secret with `openssl rand -hex 32` and keep it private.

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017
JWT_SECRET=replace-with-a-generated-secret
```

Run `npm run dev` and visit [localhost:3000](http://localhost:3000). Sign up with your shop name, then add a customer and record credit or a payment. Set your UPI ID under **Settings** to use payment reminders.

Run `npm run build` followed by `npm start` for production. Set `COOKIE_SECURE=true` behind HTTPS. Use `--port` or `--hostname` with the Next.js CLI to change the listener. Set `MONGODB_DB` to use a database other than `kirana`. Multiple app instances should use the same JWT secret and database. The in-process login rate limiter is per instance, so deployments spanning multiple instances should also rate-limit at the reverse proxy.

## Using the ledger

- The dashboard adds positive balances to calculate what is pending. Customer advances stay on their own ledgers. Monthly collections include payments recorded in the current India-time calendar month.
- Reminders prefill a WhatsApp or SMS message addressed to the customer with the pending amount and a UPI URI. Review and send it in the messaging app. UPI payments are recorded manually after receipt.
- Sign in and open the ledger online at least once. In the production build on HTTPS or localhost, the service worker caches the app shell for offline reloads. Use `npm start` after a build to test offline reloads. Customer and transaction changes persist in this browser while offline and sync when the app reconnects. If the app was closed, reopen it to sync. Use a trusted browser profile because offline copies are stored on the device. First-time sign-in and UPI settings changes require the server.
- Existing prototype records without an owner remain in MongoDB. They are hidden from all shops until an administrator can establish which shop owns them.

## Next.js API

| Endpoint | Purpose |
| --- | --- |
| `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout` | Manage the shop session |
| `GET /api/auth/session`, `PATCH /api/settings` | Read the session and update the UPI ID |
| `GET /api/ledger`, `GET /api/dashboard` | Read the ledger snapshot and MongoDB-aggregated report |
| `GET /api/customers`, `POST /api/customers` | List and add customers |
| `GET /api/customers/:id` | Read one customer |
| `GET /api/customers/:id/entries`, `POST /api/customers/:id/entries` | List and record credit and payment entries |
| `GET /api/health`, `GET /api/db-check` | Check app and database readiness |

Write requests use JSON. Customer and entry creation accept client-generated 24-character hexadecimal IDs. A retry with the same ID and content is safe. Entries store `amountPaise` as an integer, `date` as `YYYY-MM-DD`, and `type` as `credit` or `payment`.
