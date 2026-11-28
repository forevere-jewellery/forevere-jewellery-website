insert into public.categories (name, slug, description, sort_order) values
  ('Necklaces', 'necklaces', 'Meaningful layers and little statement pieces.', 1),
  ('Earrings', 'earrings', 'Everyday studs, hoops and occasion favourites.', 2),
  ('Rings', 'rings', 'A little reminder, worn close.', 3),
  ('Bracelets', 'bracelets', 'Easy keepsakes for your everyday.', 4),
  ('Anklets', 'anklets', 'A little sparkle for sunny days.', 5),
  ('Pendants', 'pendants', 'Small symbols with a story to tell.', 6)
on conflict (slug) do nothing;

insert into public.products (name, slug, description, category_id, price, discount_percent, stock_quantity, images, is_featured, is_active)
select p.name, p.slug, p.description, c.id, p.price, p.discount_percent, p.stock_quantity, p.images, p.is_featured, true
from (values
  ('Luna Pearl Necklace', 'luna-pearl-necklace', 'A delicate strand for days that deserve a little extra.', 'necklaces', 7590::numeric, 0::numeric, 8, array[]::text[], true),
  ('Dainty Layer Chain', 'dainty-layer-chain', 'A fine chain made for your favourite combinations.', 'necklaces', 4290::numeric, 0::numeric, 14, array[]::text[], false),
  ('Golden Hour Chain', 'golden-hour-chain', 'A softly gleaming everyday chain.', 'necklaces', 5890::numeric, 10::numeric, 9, array[]::text[], true),
  ('Golden Hour Hoops', 'golden-hour-hoops', 'Lightweight hoops that feel right from morning to midnight.', 'earrings', 4290::numeric, 0::numeric, 15, array[]::text[], true),
  ('Soft Light Studs', 'soft-light-studs', 'A quiet glimmer, finished by hand.', 'earrings', 3190::numeric, 0::numeric, 16, array[]::text[], false),
  ('Mini Bloom Drops', 'mini-bloom-drops', 'A small floral detail with a little personality.', 'earrings', 4890::numeric, 0::numeric, 10, array[]::text[], false),
  ('The Sol Edit', 'the-sol-edit', 'A luminous everyday ring with a softly polished finish.', 'rings', 6890::numeric, 10::numeric, 12, array[]::text[], true),
  ('Everyday Signet', 'everyday-signet', 'A modern heirloom in a clean, sculpted silhouette.', 'rings', 5290::numeric, 0::numeric, 10, array[]::text[], true),
  ('Orbit Band', 'orbit-band', 'A graceful, easy-to-layer band.', 'rings', 3790::numeric, 0::numeric, 18, array[]::text[], false),
  ('Daisy Chain Bracelet', 'daisy-chain-bracelet', 'A fine chain with a tiny keepsake charm.', 'bracelets', 3890::numeric, 0::numeric, 11, array[]::text[], true),
  ('Golden Link Bracelet', 'golden-link-bracelet', 'A polished link bracelet with a comfortable fit.', 'bracelets', 6290::numeric, 0::numeric, 7, array[]::text[], false),
  ('Beaded Light Cuff', 'beaded-light-cuff', 'Tiny gold details create an understated glimmer.', 'bracelets', 4590::numeric, 5::numeric, 12, array[]::text[], false),
  ('Sunlit Anklet', 'sunlit-anklet', 'A delicate chain made for long, bright days.', 'anklets', 2990::numeric, 0::numeric, 12, array[]::text[], true),
  ('Tiny Star Anklet', 'tiny-star-anklet', 'A little star to keep close, wherever you go.', 'anklets', 3490::numeric, 0::numeric, 10, array[]::text[], false),
  ('Barely There Anklet', 'barely-there-anklet', 'A minimal finishing touch with a gentle shine.', 'anklets', 2790::numeric, 0::numeric, 14, array[]::text[], false),
  ('Keepsake Heart Pendant', 'keepsake-heart-pendant', 'A simple heart, made to mean something different to everyone.', 'pendants', 4290::numeric, 0::numeric, 9, array[]::text[], true),
  ('Initial Pendant', 'initial-pendant', 'A personal little detail for a favourite chain.', 'pendants', 4990::numeric, 0::numeric, 12, array[]::text[], false),
  ('Moonstone Drop Pendant', 'moonstone-drop-pendant', 'A soft, luminous stone in a graceful setting.', 'pendants', 6790::numeric, 0::numeric, 6, array[]::text[], false)
) as p(name, slug, description, category_slug, price, discount_percent, stock_quantity, images, is_featured)
join public.categories c on c.slug = p.category_slug
on conflict (slug) do nothing;

insert into public.homepage_content (singleton, hero_headline, hero_subheadline, about_us_text)
values (true, 'Little treasures. Lasting stories.', 'Thoughtful jewellery for all the moments that make you, you.', 'We make considered, feel-good pieces that turn the everyday into something worth remembering.')
on conflict (singleton) do nothing;

insert into public.payment_methods(name, enabled, icon) values
  ('Card', false, 'credit-card'), ('UPI', false, 'smartphone'), ('Net Banking', false, 'landmark'),
  ('Wallet', false, 'wallet'), ('Cash on Delivery', true, 'banknote')
on conflict (name) do nothing;
