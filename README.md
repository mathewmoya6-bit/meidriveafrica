<<<<<<< HEAD
# MEI Drive Africa — Backend

Node/Express backend that handles M-Pesa STK Push payments for the MEI Drive Africa
frontend, backed by Supabase for storage. Deployed on Render at
`https://meidriveafrica-e0po.onrender.com`.

## What this does

- `POST /api/payments/mpesa/initiate` — triggers an STK push to the customer's phone,
  stores a `pending` row in `payments`
- `POST /api/payments/mpesa/callback` — Safaricom hits this when the customer
  completes/cancels the prompt; updates the payment and creates the enrollment
- `GET /api/payments/mpesa/status/:checkoutRequestId` — used by the frontend's polling
  loop to check payment status
- `POST /api/payments/mpesa/timeout`, `/result`, `/validation`, `/confirmation` —
  auxiliary Daraja callback endpoints kept for completeness

The frontend's own Supabase calls (auth, listing courses/quiz questions, reading a
user's own enrollments) go straight from the browser to Supabase using the anon key —
this backend is only involved in the M-Pesa payment flow, which needs the service role
key and the M-Pesa secrets, neither of which should ever reach the browser.

## Setup

1. `npm install`
2. Copy `.env.example` to `.env` and fill in real values **locally only** — never commit
   `.env`.
3. Run `schema.sql` in the Supabase SQL editor to create the `payments` and
   `enrollments` tables.
4. `npm run dev` (uses nodemon) or `npm start`.

## Deploying on Render

1. Push this repo (without `.env`) to GitHub.
2. New Web Service on Render → connect the repo.
3. Build command: `npm install`. Start command: `npm start`.
4. Add every variable from `.env.example` under Render's **Environment** tab —
   this is where the real M-Pesa and Supabase secrets go, not in the repo.
5. In the Safaricom Daraja portal, register the production callback/timeout/result
   URLs pointing at your Render domain (they must match `MPESA_CALLBACK_URL` etc.
   exactly, including `https://`).

## Rotate your M-Pesa credentials

Because the Consumer Key/Secret/Passkey were shared in a chat conversation, treat them
as compromised: generate a new Consumer Key/Secret pair for this app in the Daraja
portal, and only ever paste secrets into Render's environment variable UI or a local
`.env` file that's gitignored — not into a chat or a committed file.

## Notes on the STK push flow

- `AccountReference` is capped at 12 characters by Daraja, so this backend sends
  `C<courseId>` — adjust `routes/payments.js` if you need a different reference scheme.
- The callback endpoint always responds `200` immediately (Safaricom will hammer the
  URL with retries otherwise) and does the actual DB work after responding.
- `stkQuery` in `services/mpesaService.js` is available if you want to add a manual
  "check with Safaricom directly" fallback instead of relying solely on the callback.
=======
# MEI DRIVE AFRICA 🚗

NTSA-approved driver training platform in Kenya.

## 🚀 Quick Start

### Prerequisites
- Supabase account (free tier works)
- GitHub account
- Netlify/Vercel account (for hosting)

### Setup Instructions

1. **Clone repository**
```bash
git clone https://github.com/YOUR_USERNAME/mei-drive-africa.git
cd mei-drive-africa
>>>>>>> 4380fed575cf85ff229da223ca3bbe410c51c88a
