# Handoff: Google-only customer sign-in

## Goal
Customers should sign in or create an account with Google only. Keep the separate admin email-and-password login and other store features working.

## Where things stand
- The Google OAuth start endpoint now calls Supabase Auth and returns users through `/auth/callback` with a safe in-site return path.
- `/login`, `/signup`, and the storefront sign-in popup display the Google-only experience.
- Customer password and phone sign-in endpoints now reject attempts; the admin login endpoint remains separate.
- The database migration creates a customer profile for new Supabase Auth users. The callback denies admin-role accounts from customer OAuth.
- Production commit `d9d3030` is READY on Vercel and the `www.foreverejewellery.in` alias points to it.
- `npm run build` passed and `npm run lint` finished with zero errors (six pre-existing warnings in unrelated files).
- Vercel's production environment has `NEXT_PUBLIC_SITE_URL=https://www.foreverejewellery.in` and the expected Supabase project URL. Secret values were not inspected.
- Google OAuth has not yet been verified through a full live Google account round trip. Supabase's allowed redirect URL configuration was not independently inspected.

## Files involved
- `src/app/api/auth/google/route.ts`
- `src/components/google-auth-button.tsx`
- `src/components/auth-form.tsx`
- `src/components/auth-popup.tsx`
- `src/app/login/page.tsx`
- `src/app/signup/page.tsx`
- `src/app/globals.css`
- `src/app/auth/callback/route.ts`
- `src/app/api/auth/login/route.ts`
- `src/app/api/auth/signup/route.ts`
- `src/app/api/auth/phone/start/route.ts`
- `src/app/api/auth/phone/verify/route.ts`
- `supabase/migrations/202611270001_initial_schema.sql`

## What changed
- Added a rate-limited, same-origin-checked Google OAuth start route using Supabase's Google provider.
- Added a shared Google sign-in button with terms acceptance, error feedback, and a safe return path.
- Replaced customer email/password forms in both auth pages and the storefront popup with the Google-only option.
- Disabled direct customer password and phone sign-in API calls while preserving `/api/auth/admin-login`.
- Confirmed the profile trigger sets new Auth users to the customer role by default; the existing callback blocks admin accounts.
- `npm run build` passed, including TypeScript and static page generation; lint found no errors.
- Pushed commit `d9d3030` to `main`; Vercel reports deployment `dpl_GpCUQz1rhUEB9Zzddq5bkA3dVPTg` READY and assigns it to `www.foreverejewellery.in`.

## What failed and why
- The previous Google endpoint was a placeholder that always returned HTTP 503, so it could never start OAuth.
- Earlier Google sign-in attempts showed `redirect_uri_mismatch`. The screenshots showed a Supabase callback URI entered in Google Cloud, but the currently configured Supabase provider/client pairing and a successful round trip have not been independently confirmed. Do not mark OAuth end-to-end as verified yet.
- The first local build attempt hit Windows `EPERM` creating `.next`; rerunning with workspace write access succeeded.
- A local HTTP smoke check could not connect because loopback socket access was denied by the environment. Browser control was also unavailable in this chat, so the live Google account round trip remains unverified. These are environment limitations, not observed application failures.

## What to do next
1. Open `https://www.foreverejewellery.in/login` and run a Google sign-in through account selection and the site callback. Confirm new-user profile creation and existing-user login; confirm admin accounts remain denied from customer auth.
2. In Supabase Auth → URL Configuration, confirm the Site URL is `https://www.foreverejewellery.in` and the redirect allowlist includes `https://www.foreverejewellery.in/auth/callback` (or the site's accepted wildcard).
3. If Google shows `redirect_uri_mismatch`, ensure the exact OAuth client ID saved in Supabase has `https://bdpbpjukqxbyplmypfbi.supabase.co/auth/v1/callback` as an authorized redirect URI in Google Cloud. The same Google client ID must be used by the Supabase Google provider.
