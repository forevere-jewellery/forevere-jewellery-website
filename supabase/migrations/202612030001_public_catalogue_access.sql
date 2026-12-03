-- Guests can browse active catalogue items and read their public reviews.
-- Product writes remain restricted to store administrators.
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.reviews enable row level security;

drop policy if exists categories_public_read on public.categories;
create policy categories_public_read
  on public.categories for select to anon, authenticated
  using (true);

drop policy if exists products_public_read on public.products;
create policy products_public_read
  on public.products for select to anon, authenticated
  using (is_active = true or public.is_admin());

drop policy if exists reviews_public_read on public.reviews;
create policy reviews_public_read
  on public.reviews for select to anon, authenticated
  using (true);

grant select on public.categories, public.products, public.reviews to anon;
grant execute on function public.search_products(text) to anon;
