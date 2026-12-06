# Teacher Alex booking

Implementation branch: custom lesson booking, Neon managed sign-in, verified-email checks, Stripe Checkout, signed payment webhooks, pack credit ledger, transactional credit redemption, Google Calendar free/busy checks and deterministic calendar invitations.

## Test deployment

Use the Neon `booking-implementation` branch (`br-damp-paper-bke4sj8f`) in project `curly-field-55651680`, database `teacher_alex`. Migration `002_booking_app.sql` has been applied there. The main branch has not received that migration. Keep sandbox Stripe keys separate from live keys.

Vercel framework: Other. Build: `npm run build`. Output: `public`. Serverless handlers live in `api/`.

Configure the variables in `.env.example` through Vercel environment settings. DATABASE_URL must be the pooled URL for the intended test branch. Never commit credentials. Set NEON_AUTH_BASE_URL to the matching test branch's managed Auth URL and register the exact preview origin as a trusted domain in Neon Auth. The build uses the same Auth URL as the API. APP_URL must equal the deployed preview origin.

STRIPE_SECRET_KEY must be from the new personal account's sandbox. Create a webhook for `APP_URL/api/stripe-webhook` subscribing to `checkout.session.completed`, `checkout.session.expired`, and `checkout.session.async_payment_failed`. Save its signing secret as STRIPE_WEBHOOK_SECRET. STRIPE_TAX_ENABLED defaults to false while personal GST status is unresolved. The old account's Australian tax registration is separate and has not been removed by this change.

For Google Calendar, create a web OAuth client with callback `APP_URL/api/google-callback`. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET. Generate APP_ENCRYPTION_KEY with `openssl rand -base64 32`; it encrypts the offline Calendar token in the database. Sign in with the verified teacher account, open `/admin.html`, connect Google Calendar, and set weekly hours. The default schedule is closed. Busy checks include the teacher's primary, Preply, and italki calendars; any failed calendar check closes availability.

The legacy Google booking page remains a link while configuration is incomplete; fake times and simulated payments are never displayed.

## Validation

`npm run build` and `npm test` pass locally. Ten tests exercise scheduling boundaries, notice periods, daylight saving, and webhook signature rejection. Direct database integration tests were blocked by local network access; live/sandbox payment, account, credit, invitation and email flows remain to be exercised on the configured preview deployment. No real payments have been initiated.

## Before release

Test new signup, email verification, sign-out/sign-in, session reload, password reset, purchases, repeated webhook delivery, credit redemption, overlapping purchase attempts and the one-intro limit. Verify Google invitations and Meet links. A paid lesson whose calendar changed remains pending for webhook retry/teacher review and must never be shown as confirmed. Refund automation is not yet implemented; refunds require teacher review and credit adjustment before release. Production can serve the booking page with the Google Calendar fallback while BOOKING_ENABLED is unset or false. Set BOOKING_ENABLED=true in the sandbox when its credentials and schedule are configured. Enable it in production only after the end-to-end checks pass and payment recovery and refund handling are completed. Group reservations require a separate schedule and booking flow.
