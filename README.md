# Forevere Jewellery

A jewellery storefront and private admin studio built with Next.js, Supabase, and TypeScript.

## Local setup

1. Install Node.js 20.9 or newer and run `npm install`.
2. Create a Supabase project. Copy `.env.example` to `.env.local`, then fill in the Supabase project URL, anon key, and service role key. Keep `.env.local` private; never commit it or paste secrets into support requests.
3. In the Supabase SQL editor, run `supabase/migrations/202611270001_initial_schema.sql`, then `supabase/seed.sql`.
4. Configure Supabase Auth site URL and redirect URLs for `http://localhost:3000/auth/callback` and your production domain. Set up Google OAuth in Supabase to enable the Google buttons. Configure an SMS provider in Supabase Auth to enable phone verification.
5. Set `ADMIN_INITIAL_PASSWORD` in `.env.local` to a unique, strong password, then run `npm run seed:admin` once. The script creates or updates the configured admin account through Supabase Auth and assigns its role. It does not print the password. Remove the initial password from the environment after seeding.
6. Run `npm run dev` and open `http://localhost:3000`.

## Features

- Supabase-backed catalogue, images, accounts, carts, addresses, orders, promotions, loyalty, and homepage content.
- Email/password verification, password recovery, Google sign-in, and optional phone OTP.
- Atomic database checkout with server-side prices, discounts, stock checks, and idempotency.
- Role-checked admin studio for catalogue, orders, promotions, homepage, payment methods, and loyalty settings.
- Row-level security across application tables and admin-only catalogue media uploads.

Payments are configured as unavailable until a provider is connected. The included mock payment adapter is for local development only. Do not treat it as a production payment integration.

## Useful commands

- `npm run dev` — local development
- `npm run build` — production build
- `npm run lint` — lint the project
- `npm run seed:admin` — one-time admin account setup

Before launch, configure real payment and SMS providers, verify Supabase redirect URLs and storage policies, review the CSP for the production domain, and remove any temporary development provider settings.
