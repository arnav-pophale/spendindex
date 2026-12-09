# SpendIndex launch checklist

This patch prepares the existing Heritage app for a single-origin Railway deployment and adds email-verified accounts. It does not deploy the app, copy financial records, or prove production readiness.

## Local setup

1. Back up the local database before applying `backend/sql/004_email_auth.sql`. The migration adds six columns and an index. It retains old accounts and financial records but marks existing accounts unverified until their owners complete an email link and choose a new password. Keep the database local. Never apply `003_assign_legacy_MANUAL.sql` to the cloud database.
2. Set up a Brevo transactional email account, authorize sending, verify the sender and authenticate the sending domain as required by Brevo. Disable click tracking for authentication emails if enabled. Use a dedicated project sender. Keep the API key out of Git and chat.
3. Start the backend with `BREVO_API_KEY`, `APP_MAIL_FROM` and `APP_BASE_URL=http://localhost:5173` set in its environment. Use your existing ignored local database configuration. Do not activate the prod profile locally. Start Vite normally.
4. Rebuild with `./mvnw -B -DskipTests package` in `backend` and `npm ci && npm run build` in `frontend`. A build is not a security test.
5. Create two disposable accounts and confirm: registration email delivery, verification link opens, unverified login fails, password confirmation, verified login, resend, wrong password, expired/used link rejection, password reset, old-password rejection, and old sessions losing access after reset. Use synthetic transactions only.
6. Run `python3 scripts/smoke_test.py` against localhost using the two verified accounts. Manually test budgets and isolation, CSV import including invalid input and duplicates, charts, empty state, theme persistence, mobile layout and refresh persistence.

## Production (only after local checks pass)

Use one Railway application service built by the root Dockerfile and a new PostgreSQL service. App variables: `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD` (reference the private Postgres service's variables), `BREVO_API_KEY`, `APP_MAIL_FROM`, `APP_BASE_URL` (final public HTTPS origin). Set `SPRING_PROFILES_ACTIVE=prod` if overriding the Docker default. Do not expose Postgres publicly. New schema initialization starts from an empty database, not your local financial records. Use one application instance for the current in-memory sessions and rate limiter.

The public app is a portfolio demonstration, not a regulated financial service. Do not collect real financial or bank credentials. Remaining hardening for a general-audience service includes distributed per-client abuse controls, email delivery monitoring, account deletion/privacy policy, dependency audit, and more automated tests. A global 60-auth-attempts/minute limiter and per-address email cooldown are basic protections, not comprehensive abuse prevention.
