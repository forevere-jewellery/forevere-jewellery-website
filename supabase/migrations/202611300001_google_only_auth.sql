-- Require a confirmed Google identity for authenticated customer data.
-- Admin authorization is tied to the verified Google email, never public.users.role.
create or replace function public.is_verified_google_user()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u
    where u.id = (select auth.uid())
      and u.email_confirmed_at is not null
      and (
        u.raw_app_meta_data->>'provider' = 'google'
        or coalesce(u.raw_app_meta_data->'providers', '[]'::jsonb) @> '["google"]'::jsonb
      )
  )
$$;
revoke all on function public.is_verified_google_user() from public, anon;
grant execute on function public.is_verified_google_user() to authenticated;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u
    where u.id = (select auth.uid())
      and u.email_confirmed_at is not null
      and lower(u.email) = 'foreverejewellery@gmail.com'
      and (
        u.raw_app_meta_data->>'provider' = 'google'
        or coalesce(u.raw_app_meta_data->'providers', '[]'::jsonb) @> '["google"]'::jsonb
      )
  )
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Also guard SECURITY DEFINER RPC writes, which otherwise run with table-owner privileges.
create or replace function public.require_google_identity_for_personal_write()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null and not public.is_verified_google_user() then
    raise exception using errcode = '42501', message = 'Verified Google sign-in is required';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end
$$;
revoke all on function public.require_google_identity_for_personal_write() from public, anon, authenticated;

do $$
declare
  v_table text;
begin
  foreach v_table in array array[
    'users', 'addresses', 'carts', 'cart_items', 'orders', 'order_items',
    'points_ledger', 'user_coupons', 'reviews', 'customer_feedback'
  ] loop
    execute format('drop trigger if exists require_google_identity_write on public.%I', v_table);
    execute format(
      'create trigger require_google_identity_write before insert or update or delete on public.%I for each row execute function public.require_google_identity_for_personal_write()',
      v_table
    );
  end loop;
end
$$;

-- Replace role-based policies while preserving public catalog and public review reads.
drop policy if exists users_read_self_or_admin on public.users;
create policy users_read_self_or_admin on public.users for select to authenticated
  using ((public.is_verified_google_user() and id = (select auth.uid())) or public.is_admin());
drop policy if exists users_update_self_profile on public.users;
create policy users_update_self_profile on public.users for update to authenticated
  using (public.is_verified_google_user() and id = (select auth.uid()))
  with check (public.is_verified_google_user() and id = (select auth.uid()));

drop policy if exists categories_admin_write on public.categories;
create policy categories_admin_write on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists products_admin_write on public.products;
create policy products_admin_write on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists addresses_self on public.addresses;
create policy addresses_self on public.addresses for all to authenticated
  using ((public.is_verified_google_user() and user_id = (select auth.uid())) or public.is_admin())
  with check ((public.is_verified_google_user() and user_id = (select auth.uid())) or public.is_admin());
drop policy if exists carts_self on public.carts;
create policy carts_self on public.carts for all to authenticated
  using ((public.is_verified_google_user() and user_id = (select auth.uid())) or public.is_admin())
  with check ((public.is_verified_google_user() and user_id = (select auth.uid())) or public.is_admin());
drop policy if exists cart_items_self on public.cart_items;
create policy cart_items_self on public.cart_items for all to authenticated
  using (public.is_verified_google_user() and exists (
    select 1 from public.carts c where c.id = cart_id and c.user_id = (select auth.uid())
  ))
  with check (public.is_verified_google_user() and exists (
    select 1 from public.carts c where c.id = cart_id and c.user_id = (select auth.uid())
  ));
drop policy if exists orders_self_read on public.orders;
create policy orders_self_read on public.orders for select to authenticated
  using ((public.is_verified_google_user() and user_id = (select auth.uid())) or public.is_admin());
drop policy if exists order_items_self_read on public.order_items;
create policy order_items_self_read on public.order_items for select to authenticated
  using ((public.is_verified_google_user() and exists (
    select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())
  )) or public.is_admin());

drop policy if exists coupons_admin_read on public.coupons;
create policy coupons_admin_read on public.coupons for select to authenticated using (public.is_admin());
drop policy if exists coupons_admin_write on public.coupons;
create policy coupons_admin_write on public.coupons for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists tiers_admin_write on public.spend_discount_tiers;
create policy tiers_admin_write on public.spend_discount_tiers for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists offers_admin_write on public.offers;
create policy offers_admin_write on public.offers for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists points_settings_read on public.points_settings;
create policy points_settings_read on public.points_settings for select to authenticated using (public.is_verified_google_user() or public.is_admin());
drop policy if exists points_settings_admin_write on public.points_settings;
create policy points_settings_admin_write on public.points_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists points_self_read on public.points_ledger;
create policy points_self_read on public.points_ledger for select to authenticated
  using ((public.is_verified_google_user() and user_id = (select auth.uid())) or public.is_admin());
drop policy if exists redeemables_read on public.redeemable_coupons;
create policy redeemables_read on public.redeemable_coupons for select to authenticated using (public.is_verified_google_user() or public.is_admin());
drop policy if exists redeemables_admin_write on public.redeemable_coupons;
create policy redeemables_admin_write on public.redeemable_coupons for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists user_coupons_self_read on public.user_coupons;
create policy user_coupons_self_read on public.user_coupons for select to authenticated
  using ((public.is_verified_google_user() and user_id = (select auth.uid())) or public.is_admin());
drop policy if exists referral_settings_read on public.referral_settings;
create policy referral_settings_read on public.referral_settings for select to authenticated using (public.is_verified_google_user() or public.is_admin());
drop policy if exists referral_settings_admin_write on public.referral_settings;
create policy referral_settings_admin_write on public.referral_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists reviews_customer_insert on public.reviews;
create policy reviews_customer_insert on public.reviews for insert to authenticated
  with check (public.is_verified_google_user() and user_id = (select auth.uid()) and exists (
    select 1 from public.order_items oi join public.orders o on o.id = oi.order_id
    where oi.product_id = reviews.product_id and o.user_id = (select auth.uid())
  ));
drop policy if exists reviews_owner_update on public.reviews;
create policy reviews_owner_update on public.reviews for update to authenticated
  using (public.is_verified_google_user() and user_id = (select auth.uid()))
  with check (public.is_verified_google_user() and user_id = (select auth.uid()));
drop policy if exists customer_feedback_owner_read on public.customer_feedback;
create policy customer_feedback_owner_read on public.customer_feedback for select to authenticated
  using ((public.is_verified_google_user() and user_id = (select auth.uid())) or public.is_admin());
drop policy if exists customer_feedback_owner_insert on public.customer_feedback;
create policy customer_feedback_owner_insert on public.customer_feedback for insert to authenticated
  with check (public.is_verified_google_user() and user_id = (select auth.uid()));

drop policy if exists audit_admin_read on public.admin_audit_log;
create policy audit_admin_read on public.admin_audit_log for select to authenticated using (public.is_admin());
drop policy if exists homepage_admin_write on public.homepage_content;
create policy homepage_admin_write on public.homepage_content for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists payment_methods_admin_write on public.payment_methods;
create policy payment_methods_admin_write on public.payment_methods for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists product_media_admin_insert on storage.objects;
create policy product_media_admin_insert on storage.objects for insert to authenticated with check (bucket_id = 'product-media' and public.is_admin());
drop policy if exists product_media_admin_update on storage.objects;
create policy product_media_admin_update on storage.objects for update to authenticated
  using (bucket_id = 'product-media' and public.is_admin())
  with check (bucket_id = 'product-media' and public.is_admin());
drop policy if exists product_media_admin_delete on storage.objects;
create policy product_media_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'product-media' and public.is_admin());

-- Wishlist items are isolated to their owner.
create table if not exists public.wishlist_items (
  user_id uuid not null references public.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);
alter table public.wishlist_items enable row level security;
drop policy if exists wishlist_items_owner on public.wishlist_items;
create policy wishlist_items_owner on public.wishlist_items for all to authenticated
  using (public.is_verified_google_user() and user_id = (select auth.uid()))
  with check (public.is_verified_google_user() and user_id = (select auth.uid()));
revoke all on public.wishlist_items from anon, authenticated;
grant select, insert, delete on public.wishlist_items to authenticated;
create index if not exists wishlist_items_user_created_idx on public.wishlist_items(user_id, created_at desc);
