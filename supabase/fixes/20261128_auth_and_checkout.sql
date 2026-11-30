-- Repeatable repair for signup, order, rewards and rate limiting.
-- Replaces unqualified pgcrypto calls and clears stale attempt counters so users can retry.

create or replace function public.create_profile_for_auth_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.users(id, full_name, role, referral_code)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), 'customer', upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)))
  on conflict (id) do nothing;
  return new;
end $$;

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

-- Remove prior lockouts and failed counters after the function repair.
delete from public.security_rate_limits;

