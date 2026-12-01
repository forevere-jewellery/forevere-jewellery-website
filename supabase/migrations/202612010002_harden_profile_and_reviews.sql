begin;

-- Row-level security limits which user row can be reached. Column grants also
-- prevent a user from changing admin, verification, or loyalty fields in that row.
revoke update on table public.users from anon, authenticated;
grant update (full_name, phone) on table public.users to authenticated;

-- A customer may edit their own review, but cannot move it to another product
-- unless they have an order containing that product.
revoke update on table public.reviews from anon, authenticated;
grant update (rating, comment) on table public.reviews to authenticated;

drop policy if exists reviews_owner_update on public.reviews;
create policy reviews_owner_update on public.reviews for update to authenticated
  using (public.is_verified_google_user() and user_id = (select auth.uid()))
  with check (
    public.is_verified_google_user()
    and user_id = (select auth.uid())
    and exists (
      select 1
      from public.order_items oi
      join public.orders o on o.id = oi.order_id
      where oi.product_id = reviews.product_id
        and o.user_id = (select auth.uid())
    )
  );

commit;
