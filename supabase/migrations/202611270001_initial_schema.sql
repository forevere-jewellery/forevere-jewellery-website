create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

do $$ begin
  create type public.user_role as enum ('customer', 'admin');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.order_status as enum ('placed', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled');
exception when duplicate_object then null;
end $$;

create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  phone_verified boolean not null default false,
  role public.user_role not null default 'customer',
  loyalty_points integer not null default 0 check (loyalty_points >= 0),
  referral_code text not null unique,
  referred_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create table public.categories (
  id uuid primary key default gen_random_uuid(), name text not null unique, slug text not null unique,
  description text not null default '', image_url text, sort_order integer not null default 0, created_at timestamptz not null default now()
);
create table public.products (
  id uuid primary key default gen_random_uuid(), name text not null, slug text not null unique, description text not null default '',
  category_id uuid references public.categories(id) on delete set null, price numeric(12,2) not null check (price >= 0),
  discount_percent numeric(5,2) not null default 0 check (discount_percent between 0 and 100),
  stock_quantity integer not null default 0 check (stock_quantity >= 0), images text[] not null default '{}', video_url text,
  is_featured boolean not null default false, is_active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.addresses (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.users(id) on delete cascade,
  label text not null default 'Home', full_name text not null, phone text not null, line1 text not null, line2 text,
  city text not null, state text not null, pincode text not null, is_default boolean not null default false, created_at timestamptz not null default now()
);
create table public.carts (
  id uuid primary key default gen_random_uuid(), user_id uuid not null unique references public.users(id) on delete cascade, updated_at timestamptz not null default now()
);
create table public.cart_items (
  id uuid primary key default gen_random_uuid(), cart_id uuid not null references public.carts(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict, quantity integer not null check (quantity > 0),
  unique (cart_id, product_id)
);
create table public.orders (
  id uuid primary key default gen_random_uuid(), order_number text not null unique,
  idempotency_key uuid not null, user_id uuid not null references public.users(id) on delete restrict,
  status public.order_status not null default 'placed', subtotal numeric(12,2) not null check (subtotal >= 0),
  discount_amount numeric(12,2) not null default 0 check (discount_amount >= 0), coupon_code text,
  shipping_address_id uuid references public.addresses(id) on delete set null, shipping_address_snapshot jsonb not null,
  payment_method text not null default 'Cash on Delivery', payment_status text not null default 'pending',
  total numeric(12,2) not null check (total >= 0), is_gift boolean not null default false, gift_message text,
  created_at timestamptz not null default now(), unique (user_id, idempotency_key)
);
create table public.order_items (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null, product_name_snapshot text not null,
  price_snapshot numeric(12,2) not null check (price_snapshot >= 0), quantity integer not null check (quantity > 0)
);
create table public.coupons (
  id uuid primary key default gen_random_uuid(), code text not null unique, discount_percent numeric(5,2) check (discount_percent between 0 and 100),
  discount_amount numeric(12,2) check (discount_amount >= 0), min_order_value numeric(12,2) not null default 0 check (min_order_value >= 0),
  max_uses integer check (max_uses is null or max_uses >= 0), times_used integer not null default 0 check (times_used >= 0),
  active boolean not null default true, expires_at timestamptz, created_at timestamptz not null default now(),
  check ((discount_percent is null) <> (discount_amount is null))
);
create table public.spend_discount_tiers (
  id uuid primary key default gen_random_uuid(), min_spend numeric(12,2) not null check (min_spend >= 0),
  discount_percent numeric(5,2) not null check (discount_percent between 0 and 100), unique (min_spend)
);
create table public.offers (
  id uuid primary key default gen_random_uuid(), title text not null, description text not null default '', bank_or_payment_method text,
  discount_detail text not null default '', image_url text, active boolean not null default true, sort_order integer not null default 0
);
create table public.points_settings (
  id boolean primary key default true check (id), points_per_currency_unit numeric(8,3) not null default 1 check (points_per_currency_unit >= 0),
  point_name_singular text not null default 'Point', point_name_plural text not null default 'Points', point_to_coupon_conversion_rules jsonb not null default '[]'
);
insert into public.points_settings(id) values(true) on conflict do nothing;
create table public.points_ledger (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.users(id) on delete cascade,
  points integer not null, reason text not null, order_id uuid references public.orders(id) on delete set null, created_at timestamptz not null default now()
);
create table public.redeemable_coupons (
  id uuid primary key default gen_random_uuid(), points_cost integer not null check (points_cost > 0), coupon_id uuid not null unique references public.coupons(id) on delete cascade
);
create table public.user_coupons (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.users(id) on delete cascade,
  coupon_id uuid not null references public.coupons(id) on delete restrict, coupon_code text not null unique,
  redeemed_at timestamptz not null default now(), used_order_id uuid references public.orders(id) on delete set null
);
create table public.referral_settings (
  singleton boolean primary key default true check(singleton), referrer_reward integer not null default 0 check(referrer_reward >= 0),
  referee_reward integer not null default 0 check(referee_reward >= 0)
);
insert into public.referral_settings(singleton) values(true) on conflict do nothing;
create table public.reviews (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade, rating integer not null check (rating between 1 and 5),
  comment text not null default '', created_at timestamptz not null default now(), unique (product_id, user_id)
);
create table public.admin_audit_log (
  id uuid primary key default gen_random_uuid(), admin_id uuid references public.users(id) on delete set null,
  action text not null, table_name text not null, record_id text, details jsonb not null default '{}', created_at timestamptz not null default now()
);
create table public.homepage_content (
  singleton boolean primary key default true check (singleton), hero_image text, hero_headline text not null default '',
  hero_subheadline text not null default '', about_us_text text not null default '', updated_at timestamptz not null default now()
);
create table public.payment_methods (
  id uuid primary key default gen_random_uuid(), name text not null unique, enabled boolean not null default false, icon text
);
create table public.security_rate_limits (
  identity_hash text primary key, window_started_at timestamptz not null, attempts integer not null default 0,
  locked_until timestamptz
);
alter table public.security_rate_limits enable row level security;
revoke all on public.security_rate_limits from anon, authenticated;
create index products_category_active_idx on public.products(category_id, is_active);
create index products_search_idx on public.products using gin ((name || ' ' || description) gin_trgm_ops);
create index addresses_user_idx on public.addresses(user_id);
create unique index addresses_one_default_per_user_idx on public.addresses(user_id) where is_default;
create index orders_user_created_idx on public.orders(user_id, created_at desc);
create index points_user_created_idx on public.points_ledger(user_id, created_at desc);

create or replace function public.search_products(p_query text)
returns table(id uuid, slug text, name text, description text, price numeric, discount_percent numeric,
  stock_quantity integer, images text[], category_name text, score real)
language sql stable security invoker set search_path = public, extensions, pg_catalog as $$
  select p.id, p.slug, p.name, p.description, p.price, p.discount_percent, p.stock_quantity,
    p.images, c.name, greatest(similarity(p.name, p_query), similarity(p.description, p_query)) as score
  from public.products p left join public.categories c on c.id = p.category_id
  where p.is_active and (p.name % p_query or p.description % p_query or p.name ilike '%' || p_query || '%')
  order by score desc, p.created_at desc limit 30
$$;
revoke all on function public.search_products(text) from public;
grant execute on function public.search_products(text) to anon, authenticated;

create or replace function public.save_address(p_label text, p_full_name text, p_phone text, p_line1 text, p_line2 text,
  p_city text, p_state text, p_pincode text, p_is_default boolean default false)
returns public.addresses language plpgsql security definer set search_path = '' as $$
declare v_user_id uuid := auth.uid(); v_address public.addresses%rowtype;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if p_is_default or not exists(select 1 from public.addresses a where a.user_id = v_user_id) then
    update public.addresses set is_default = false where user_id = v_user_id;
    p_is_default := true;
  end if;
  insert into public.addresses(user_id, label, full_name, phone, line1, line2, city, state, pincode, is_default)
  values(v_user_id, trim(p_label), trim(p_full_name), trim(p_phone), trim(p_line1), nullif(trim(p_line2), ''), trim(p_city), trim(p_state), trim(p_pincode), p_is_default)
  returning * into v_address;
  return v_address;
end $$;
revoke all on function public.save_address(text, text, text, text, text, text, text, text, boolean) from public, anon;
grant execute on function public.save_address(text, text, text, text, text, text, text, text, boolean) to authenticated;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.users u where u.id = (select auth.uid()) and u.role = 'admin')
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

create or replace function public.create_profile_for_auth_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.users(id, full_name, role, referral_code)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), 'customer', upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.create_profile_for_auth_user();

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$ begin new.updated_at = now(); return new; end $$;
create trigger products_updated before update on public.products for each row execute function public.touch_updated_at();
create trigger carts_updated before update on public.carts for each row execute function public.touch_updated_at();

alter table public.users enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.addresses enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.coupons enable row level security;
alter table public.spend_discount_tiers enable row level security;
alter table public.offers enable row level security;
alter table public.points_settings enable row level security;
alter table public.points_ledger enable row level security;
alter table public.redeemable_coupons enable row level security;
alter table public.user_coupons enable row level security;
alter table public.referral_settings enable row level security;
alter table public.reviews enable row level security;
alter table public.admin_audit_log enable row level security;
alter table public.homepage_content enable row level security;
alter table public.payment_methods enable row level security;

create policy users_read_self_or_admin on public.users for select to authenticated using (id = (select auth.uid()) or public.is_admin());
create policy users_update_self_profile on public.users for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
grant update(full_name, phone) on public.users to authenticated;
create policy categories_public_read on public.categories for select to anon, authenticated using (true);
create policy categories_admin_write on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy products_public_read on public.products for select to anon, authenticated using (is_active or public.is_admin());
create policy products_admin_write on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy addresses_self on public.addresses for all to authenticated using (user_id = (select auth.uid()) or public.is_admin()) with check (user_id = (select auth.uid()) or public.is_admin());
create policy carts_self on public.carts for all to authenticated using (user_id = (select auth.uid()) or public.is_admin()) with check (user_id = (select auth.uid()) or public.is_admin());
create policy cart_items_self on public.cart_items for all to authenticated using (exists(select 1 from public.carts c where c.id = cart_id and (c.user_id = (select auth.uid()) or public.is_admin()))) with check (exists(select 1 from public.carts c where c.id = cart_id and (c.user_id = (select auth.uid()) or public.is_admin())));
create policy orders_self_read on public.orders for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
create policy order_items_self_read on public.order_items for select to authenticated using (exists(select 1 from public.orders o where o.id = order_id and (o.user_id = (select auth.uid()) or public.is_admin())));
create policy coupons_admin_read on public.coupons for select to authenticated using (public.is_admin());
create policy coupons_admin_write on public.coupons for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy tiers_public_read on public.spend_discount_tiers for select to anon, authenticated using (true);
create policy tiers_admin_write on public.spend_discount_tiers for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy offers_public_read on public.offers for select to anon, authenticated using (active or public.is_admin());
create policy offers_admin_write on public.offers for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy points_settings_read on public.points_settings for select to authenticated using (true);
create policy points_settings_admin_write on public.points_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy points_self_read on public.points_ledger for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
create policy redeemables_read on public.redeemable_coupons for select to authenticated using (true);
create policy redeemables_admin_write on public.redeemable_coupons for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy user_coupons_self_read on public.user_coupons for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
create policy referral_settings_read on public.referral_settings for select to authenticated using (true);
create policy referral_settings_admin_write on public.referral_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy reviews_public_read on public.reviews for select to anon, authenticated using (true);
create policy reviews_customer_insert on public.reviews for insert to authenticated with check (user_id = (select auth.uid()));
create policy reviews_owner_update on public.reviews for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy audit_admin_read on public.admin_audit_log for select to authenticated using (public.is_admin());
create policy homepage_public_read on public.homepage_content for select to anon, authenticated using (true);
create policy homepage_admin_write on public.homepage_content for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy payment_methods_read on public.payment_methods for select to authenticated using (enabled or public.is_admin());
create policy payment_methods_admin_write on public.payment_methods for all to authenticated using (public.is_admin()) with check (public.is_admin());

create view public.public_coupon_metadata with (security_barrier = true) as
  select code, discount_percent, discount_amount, min_order_value, expires_at
  from public.coupons c where active and not exists(select 1 from public.user_coupons uc where uc.coupon_code = c.code);
grant select on public.public_coupon_metadata to anon, authenticated;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('product-media', 'product-media', true, 10485760, array['image/jpeg','image/png','image/webp','video/mp4'])
on conflict (id) do nothing;
create policy product_media_public_read on storage.objects for select to anon, authenticated using (bucket_id = 'product-media');
create policy product_media_admin_insert on storage.objects for insert to authenticated with check (bucket_id = 'product-media' and public.is_admin());
create policy product_media_admin_update on storage.objects for update to authenticated using (bucket_id = 'product-media' and public.is_admin()) with check (bucket_id = 'product-media' and public.is_admin());
create policy product_media_admin_delete on storage.objects for delete to authenticated using (bucket_id = 'product-media' and public.is_admin());

-- Remove broad default table access, then grant only the operations exposed by policies.
revoke all on public.users, public.categories, public.products, public.addresses, public.carts, public.cart_items,
  public.orders, public.order_items, public.coupons, public.spend_discount_tiers, public.offers,
  public.points_settings, public.points_ledger, public.redeemable_coupons, public.reviews,
  public.user_coupons, public.referral_settings, public.admin_audit_log, public.homepage_content, public.payment_methods from anon, authenticated;
grant select on public.users, public.categories, public.products, public.addresses, public.carts, public.cart_items,
  public.orders, public.order_items, public.coupons, public.spend_discount_tiers, public.offers,
  public.points_settings, public.points_ledger, public.redeemable_coupons, public.reviews,
  public.user_coupons, public.referral_settings, public.admin_audit_log, public.homepage_content, public.payment_methods to authenticated;
grant select on public.categories, public.products, public.offers, public.homepage_content to anon;
grant update(full_name, phone) on public.users to authenticated;
grant insert, update, delete on public.addresses, public.carts, public.cart_items, public.reviews to authenticated;
grant insert, update, delete on public.categories, public.products, public.coupons, public.spend_discount_tiers,
  public.offers, public.points_settings, public.redeemable_coupons, public.homepage_content, public.payment_methods to authenticated;
revoke insert, update, delete on public.categories, public.products, public.coupons, public.spend_discount_tiers,
  public.offers, public.points_settings, public.redeemable_coupons, public.referral_settings, public.homepage_content, public.payment_methods from authenticated;
revoke insert, update, delete on public.carts, public.cart_items, public.user_coupons from authenticated;
revoke insert, update, delete on public.security_rate_limits from anon, authenticated;
grant usage, select on all sequences in schema public to authenticated;

create or replace function public.create_order(
  p_address_id uuid,
  p_idempotency_key uuid,
  p_coupon_code text default null,
  p_payment_method text default 'Cash on Delivery'
)
returns table(order_id uuid, order_number text, order_total numeric)
language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_cart_id uuid;
  v_address jsonb;
  v_subtotal numeric(12,2) := 0;
  v_discount numeric(12,2) := 0;
  v_total numeric(12,2) := 0;
  v_coupon public.coupons%rowtype;
  v_tier public.spend_discount_tiers%rowtype;
  v_order_id uuid;
  v_order_number text;
  v_item record;
  v_points integer := 0;
  v_referrer uuid;
  v_referrer_reward integer := 0;
  v_referee_reward integer := 0;
  v_order_count integer := 0;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if p_idempotency_key is null then raise exception 'Idempotency key required'; end if;
  if not exists(select 1 from public.payment_methods m where m.name = p_payment_method and m.enabled) then raise exception 'Payment method unavailable'; end if;
  select o.id, o.order_number, o.total into v_order_id, v_order_number, v_total
    from public.orders o where o.user_id = v_user_id and o.idempotency_key = p_idempotency_key;
  if v_order_id is not null then return query select v_order_id, v_order_number, v_total; return; end if;

  select to_jsonb(a) into v_address from public.addresses a where a.id = p_address_id and a.user_id = v_user_id for share;
  if v_address is null then raise exception 'Shipping address not found'; end if;
  select c.id into v_cart_id from public.carts c where c.user_id = v_user_id for update;
  if v_cart_id is null then raise exception 'Cart is empty'; end if;

  -- Stable lock ordering avoids deadlocks; every price is read and computed here.
  for v_item in
    select ci.product_id, ci.quantity, p.name, p.price, p.discount_percent, p.stock_quantity
    from public.cart_items ci join public.products p on p.id = ci.product_id
    where ci.cart_id = v_cart_id and p.is_active
    order by p.id for update of p
  loop
    if v_item.quantity > v_item.stock_quantity then raise exception 'Insufficient stock'; end if;
    v_subtotal := v_subtotal + round(v_item.price * (1 - v_item.discount_percent / 100), 2) * v_item.quantity;
  end loop;
  if v_subtotal <= 0 then raise exception 'Cart is empty'; end if;

  select t.* into v_tier from public.spend_discount_tiers t where t.min_spend <= v_subtotal order by t.min_spend desc limit 1;
  if found then v_discount := round(v_subtotal * v_tier.discount_percent / 100, 2); end if;
  if p_coupon_code is not null and length(trim(p_coupon_code)) > 0 then
    select c.* into v_coupon from public.coupons c where c.code = upper(trim(p_coupon_code)) for update;
    if not found or not v_coupon.active or (v_coupon.expires_at is not null and v_coupon.expires_at <= now())
      or (v_coupon.max_uses is not null and v_coupon.times_used >= v_coupon.max_uses)
      or v_subtotal < v_coupon.min_order_value
      or exists(select 1 from public.user_coupons uc where uc.coupon_code = upper(trim(p_coupon_code)) and (uc.user_id <> v_user_id or uc.used_order_id is not null)) then raise exception 'Coupon is unavailable'; end if;
    if v_coupon.discount_percent is not null then
      v_discount := v_discount + round((v_subtotal - v_discount) * v_coupon.discount_percent / 100, 2);
    else
      v_discount := v_discount + least(v_coupon.discount_amount, v_subtotal - v_discount);
    end if;
  end if;
  v_discount := least(v_subtotal, v_discount);
  v_total := v_subtotal - v_discount;
  if v_subtotal < 2500 then v_total := v_total + 100; end if;
  v_order_number := 'FJ-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
  insert into public.orders(order_number, idempotency_key, user_id, subtotal, discount_amount, coupon_code,
    shipping_address_id, shipping_address_snapshot, payment_method, total)
  values (v_order_number, p_idempotency_key, v_user_id, v_subtotal, v_discount,
    case when p_coupon_code is null then null else upper(trim(p_coupon_code)) end,
    p_address_id, v_address, p_payment_method, v_total)
  returning id into v_order_id;

  for v_item in
    select ci.product_id, ci.quantity, p.name, p.price, p.discount_percent
    from public.cart_items ci join public.products p on p.id = ci.product_id
    where ci.cart_id = v_cart_id and p.is_active order by p.id
  loop
    insert into public.order_items(order_id, product_id, product_name_snapshot, price_snapshot, quantity)
    values (v_order_id, v_item.product_id, v_item.name, round(v_item.price * (1 - v_item.discount_percent / 100), 2), v_item.quantity);
    update public.products set stock_quantity = stock_quantity - v_item.quantity where id = v_item.product_id;
  end loop;
  if p_coupon_code is not null and v_coupon.id is not null then
    update public.coupons set times_used = times_used + 1 where id = v_coupon.id;
    update public.user_coupons set used_order_id = v_order_id where coupon_code = upper(trim(p_coupon_code)) and user_id = v_user_id;
  end if;
  select floor(greatest(v_subtotal - v_discount, 0) * s.points_per_currency_unit)::integer into v_points from public.points_settings s where s.id;
  if coalesce(v_points, 0) > 0 then
    update public.users set loyalty_points = loyalty_points + v_points where id = v_user_id;
    insert into public.points_ledger(user_id, points, reason, order_id) values (v_user_id, v_points, 'Order ' || v_order_number, v_order_id);
  end if;
  select u.referred_by into v_referrer from public.users u where u.id = v_user_id;
  select count(*) into v_order_count from public.orders o where o.user_id = v_user_id;
  if v_referrer is not null and v_order_count = 1 then
    select s.referrer_reward, s.referee_reward into v_referrer_reward, v_referee_reward from public.referral_settings s where s.singleton for share;
    if coalesce(v_referee_reward, 0) > 0 then
      update public.users set loyalty_points = loyalty_points + v_referee_reward where id = v_user_id;
      insert into public.points_ledger(user_id, points, reason, order_id) values (v_user_id, v_referee_reward, 'First order referral reward', v_order_id);
    end if;
    if coalesce(v_referrer_reward, 0) > 0 then
      update public.users set loyalty_points = loyalty_points + v_referrer_reward where id = v_referrer;
      insert into public.points_ledger(user_id, points, reason, order_id) values (v_referrer, v_referrer_reward, 'Referral reward', v_order_id);
    end if;
  end if;
  delete from public.cart_items where cart_id = v_cart_id;
  return query select v_order_id, v_order_number, v_total;
end $$;
revoke all on function public.create_order(uuid, uuid, text, text) from public, anon;
grant execute on function public.create_order(uuid, uuid, text, text) to authenticated;

create or replace function public.redeem_points_coupon(p_redeemable_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid(); v_cost integer; v_balance integer; v_template record;
  v_code text; v_new_coupon_id uuid;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  select u.loyalty_points into v_balance from public.users u where u.id = v_user_id for update;
  if v_balance is null then raise exception 'Profile not found'; end if;
  select r.points_cost as points_cost, c.code, c.discount_percent, c.discount_amount, c.min_order_value, c.expires_at
  into v_template
  from public.redeemable_coupons r join public.coupons c on c.id = r.coupon_id
  where r.id = p_redeemable_id and c.active and (c.expires_at is null or c.expires_at > now())
  for update of r, c;
  if not found then raise exception 'Reward unavailable'; end if;
  v_cost := v_template.points_cost;
  if v_balance < v_cost then raise exception 'Insufficient points'; end if;
  v_code := v_template.code || '-G' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into public.coupons(code, discount_percent, discount_amount, min_order_value, max_uses, active, expires_at)
  values(v_code, v_template.discount_percent, v_template.discount_amount, v_template.min_order_value, 1, true, v_template.expires_at)
  returning id into v_new_coupon_id;
  insert into public.user_coupons(user_id, coupon_id, coupon_code) values(v_user_id, v_new_coupon_id, v_code);
  update public.users set loyalty_points = loyalty_points - v_cost where id = v_user_id;
  insert into public.points_ledger(user_id, points, reason) values(v_user_id, -v_cost, 'Redeemed ' || v_code);
  return v_code;
end $$;
revoke all on function public.redeem_points_coupon(uuid) from public, anon;
grant execute on function public.redeem_points_coupon(uuid) to authenticated;

create or replace function public.complete_mock_payment(p_order_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  update public.orders set payment_status = 'paid'
  where id = p_order_id and user_id = auth.uid() and payment_method <> 'Cash on Delivery' and payment_status = 'pending';
  if found then return true; end if;
  return exists(select 1 from public.orders o where o.id = p_order_id and o.user_id = auth.uid() and o.payment_status = 'paid');
end $$;
revoke all on function public.complete_mock_payment(uuid) from public, anon;
grant execute on function public.complete_mock_payment(uuid) to authenticated;

create or replace function public.add_to_cart(p_product_id uuid, p_quantity integer default 1)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_user_id uuid := auth.uid(); v_cart_id uuid; v_stock integer; v_current integer;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if p_quantity < 1 or p_quantity > 50 then raise exception 'Invalid quantity'; end if;
  select p.stock_quantity into v_stock from public.products p where p.id = p_product_id and p.is_active for update;
  if v_stock is null then raise exception 'Product unavailable'; end if;
  insert into public.carts(user_id) values(v_user_id) on conflict(user_id) do update set updated_at = now() returning id into v_cart_id;
  select ci.quantity into v_current from public.cart_items ci where ci.cart_id = v_cart_id and ci.product_id = p_product_id for update;
  if coalesce(v_current, 0) + p_quantity > v_stock then raise exception 'Insufficient stock'; end if;
  insert into public.cart_items(cart_id, product_id, quantity) values(v_cart_id, p_product_id, p_quantity)
  on conflict(cart_id, product_id) do update set quantity = public.cart_items.quantity + excluded.quantity;
  return (select coalesce(sum(ci.quantity), 0)::integer from public.cart_items ci where ci.cart_id = v_cart_id);
end $$;
create or replace function public.set_cart_quantity(p_product_id uuid, p_quantity integer)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_user_id uuid := auth.uid(); v_cart_id uuid; v_stock integer;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if p_quantity < 1 or p_quantity > 50 then raise exception 'Invalid quantity'; end if;
  select c.id into v_cart_id from public.carts c where c.user_id = v_user_id for update;
  if v_cart_id is null then raise exception 'Cart not found'; end if;
  select p.stock_quantity into v_stock from public.products p where p.id = p_product_id and p.is_active for update;
  if v_stock is null or p_quantity > v_stock then raise exception 'Insufficient stock'; end if;
  update public.cart_items set quantity = p_quantity where cart_id = v_cart_id and product_id = p_product_id;
  if not found then raise exception 'Cart item not found'; end if;
  return (select coalesce(sum(ci.quantity), 0)::integer from public.cart_items ci where ci.cart_id = v_cart_id);
end $$;
create or replace function public.remove_from_cart(p_product_id uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_cart_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select c.id into v_cart_id from public.carts c where c.user_id = auth.uid() for update;
  if v_cart_id is null then return 0; end if;
  delete from public.cart_items where cart_id = v_cart_id and product_id = p_product_id;
  return (select coalesce(sum(ci.quantity), 0)::integer from public.cart_items ci where ci.cart_id = v_cart_id);
end $$;
revoke all on function public.add_to_cart(uuid, integer), public.set_cart_quantity(uuid, integer), public.remove_from_cart(uuid) from public, anon;
grant execute on function public.add_to_cart(uuid, integer), public.set_cart_quantity(uuid, integer), public.remove_from_cart(uuid) to authenticated;

create or replace function public.consume_rate_limit(p_identity text, p_limit integer, p_window_seconds integer, p_lock_seconds integer default 600)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_hash text := encode(extensions.digest(p_identity, 'sha256'), 'hex');
  v_result boolean;
begin
  if p_limit < 1 or p_window_seconds < 1 or p_lock_seconds < 1 then return false; end if;
  insert into public.security_rate_limits(identity_hash, window_started_at, attempts, locked_until)
  values(v_hash, now(), 1, null)
  on conflict(identity_hash) do update set
    attempts = case
      when public.security_rate_limits.locked_until > now() then public.security_rate_limits.attempts
      when public.security_rate_limits.window_started_at + make_interval(secs => p_window_seconds) <= now() then 1
      else public.security_rate_limits.attempts + 1
    end,
    window_started_at = case
      when public.security_rate_limits.locked_until > now() then public.security_rate_limits.window_started_at
      when public.security_rate_limits.window_started_at + make_interval(secs => p_window_seconds) <= now() then now()
      else public.security_rate_limits.window_started_at
    end,
    locked_until = case
      when public.security_rate_limits.locked_until > now() then public.security_rate_limits.locked_until
      when public.security_rate_limits.window_started_at + make_interval(secs => p_window_seconds) <= now() then null
      when public.security_rate_limits.attempts + 1 >= p_limit then now() + make_interval(secs => p_lock_seconds)
      else null
    end;
  select (locked_until is null or locked_until <= now()) and attempts <= p_limit
    into v_result from public.security_rate_limits where identity_hash = v_hash;
  return coalesce(v_result, false);
end $$;
revoke all on function public.consume_rate_limit(text, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer, integer) to service_role;
