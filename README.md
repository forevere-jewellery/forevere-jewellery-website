# Forevere Jewellery

A jewellery storefront and private admin studio built with Next.js, Supabase, and TypeScript.

## Local setup

1. Install Node.js 20.9 or newer and run `npm install`.
2. Create a Supabase project. Copy `.env.example` to `.env.local`, then set the Supabase project URL, publishable/anon key, and service role key. Keep `.env.local` private; never commit it or paste secret values into support requests. The service role key must stay server-side.
3. In the Supabase SQL editor, apply the files in `supabase/migrations` in filename order, then run `supabase/seed.sql`.
4. Configure the Supabase Auth site URL and redirect URLs for `http://localhost:3000/auth/callback` and the production domain. Enable Google in Supabase Auth and store the Google client secret in the Supabase provider settings, not in browser code or `.env.local`.
5. Run `npm run dev` and open `http://localhost:3000`.

## Features

- Supabase-backed catalogue, images, Google accounts, carts, addresses, orders, promotions, loyalty, and homepage content.
- Verified Google sign-in. Legacy email/password and phone sign-in endpoints are disabled.
- Atomic database checkout with server-side prices, discounts, stock checks, and idempotency.
- Role-checked admin studio for catalogue, orders, promotions, homepage, payment methods, and loyalty settings.
- Row-level security across application tables and admin-only catalogue media uploads.

Payments are configured as unavailable until a provider is connected. The included mock payment adapter is for local development only. Do not treat it as a production payment integration.

## Useful commands

- `npm run dev` — local development
- `npm run build` — production build
- `npm run lint` — lint the project

Before launch, configure a real payment provider, verify Supabase redirect URLs and storage policies, review the CSP for the production domain, and remove temporary development provider settings.
