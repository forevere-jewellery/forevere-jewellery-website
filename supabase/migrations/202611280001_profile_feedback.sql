create table if not exists public.customer_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  experience_rating integer not null check (experience_rating between 1 and 5),
  liked text not null default '' check (char_length(liked) <= 2000),
  disliked text not null default '' check (char_length(disliked) <= 2000),
  requested_styles text not null default '' check (char_length(requested_styles) <= 2000),
  created_at timestamptz not null default now()
);

alter table public.customer_feedback enable row level security;
drop policy if exists customer_feedback_owner_read on public.customer_feedback;
create policy customer_feedback_owner_read on public.customer_feedback for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists customer_feedback_owner_insert on public.customer_feedback;
create policy customer_feedback_owner_insert on public.customer_feedback for insert to authenticated
  with check (user_id = (select auth.uid()));
revoke all on public.customer_feedback from anon, authenticated;
grant select, insert on public.customer_feedback to authenticated;

drop policy if exists reviews_customer_insert on public.reviews;
create policy reviews_customer_insert on public.reviews for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.order_items oi
      join public.orders o on o.id = oi.order_id
      where oi.product_id = reviews.product_id and o.user_id = (select auth.uid())
    )
  );
