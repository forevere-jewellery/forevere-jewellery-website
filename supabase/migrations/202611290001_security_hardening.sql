-- Restrict public database surfaces and remove unused mock-payment entry points.
ALTER VIEW public.public_coupon_metadata SET (security_invoker = true);
REVOKE ALL PRIVILEGES ON TABLE public.public_coupon_metadata FROM PUBLIC, anon, authenticated;

-- These helpers are for triggers or authenticated RLS checks, not anonymous RPC calls.
REVOKE EXECUTE ON FUNCTION public.create_profile_for_auth_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
REVOKE EXECUTE ON FUNCTION public.complete_mock_payment(uuid) FROM PUBLIC, anon, authenticated;

-- pg_trgm's extension objects are reachable through the configured extensions schema.
ALTER EXTENSION pg_trgm SET SCHEMA extensions;

