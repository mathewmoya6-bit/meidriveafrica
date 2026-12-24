# DIMS compliance email notifications

The DIMS compliance dashboard remains the source of truth. This optional delivery worker emails reminders; it does not submit NTSA returns, file incident reports, or delete/archive records.

## Backend deployment

The backend route is:

`POST /api/internal/dims-compliance-notifications`

It is protected by a bearer token in `DIMS_CRON_SECRET`. It reads `public.dims_compliance_alerts`, sends through Resend, and writes delivery/idempotency records to `public.dims_notification_log`. The notification log is not accessible to anon or authenticated browser roles; the server-side service role is used only by the backend.

## Required Render environment variables

Set these on the existing MEI Drive Africa backend service:

- `RESEND_API_KEY`: Resend API key.
- `DIMS_EMAIL_FROM`: sender address on a domain verified in Resend, e.g. `DIMS Alerts <alerts@your-verified-domain>`.
- `DIMS_ALERT_EMAIL`: recipient mailbox. Current intended recipient: `mathewmoya6@gmail.com`.
- `DIMS_CRON_SECRET`: long random secret (at least 32 random bytes). Do not commit it or paste it into chat.

Resend sender-domain verification is required before email delivery can succeed. Keep all secrets in Render environment settings.

## Render Cron Job

Create a Node cron job from this repository:

- Runtime: Node
- Root directory: `backend`
- Build command: `npm install`
- Start command: `node scripts/run-dims-compliance-notifications.js`
- Schedule: `*/15 * * * *` (every 15 minutes; Render cron syntax is UTC).
- Environment variables: `BACKEND_URL=https://meidriveafrica-zj3v.onrender.com` and the same `DIMS_CRON_SECRET` value configured on the backend.

Do not create/enable the cron job until the backend and cron job have the matching secret and the Resend sender is verified. The cron script fails closed when configuration is missing.

## Reminder behavior

- Annual NTSA return: reminders at 45, 30, 14, 7 and 1 Kenya calendar days before the due date.
- Fatal incidents: one email per fatal incident when detected; the statutory 24-hour deadline remains visible in DIMS.
- Record retention: monthly reminder on the first day of the month; it asks staff to preserve/review records and never deletes them.
- Every notification has a unique idempotency key, scoped by school, to avoid repeat sends when the cron runs every 15 minutes.

## Limitations

- No email is sent until the four environment variables above are configured and the sender domain is verified.
- SMS is not implemented.
- No automated NTSA portal submission or incident notification is performed.
- Email delivery does not replace the school's legal duty to act within the statutory deadlines.
