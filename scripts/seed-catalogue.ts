import { createClient } from "@supabase/supabase-js";

const categories = [
  ["Necklaces", "necklaces", "Meaningful layers and little statement pieces."],
  ["Earrings", "earrings", "Everyday studs, hoops and occasion favourites."],
  ["Rings", "rings", "A little reminder, worn close."],
  ["Bracelets", "bracelets", "Easy keepsakes for your everyday."],
  ["Anklets", "anklets", "A little sparkle for sunny days."],
  ["Pendants", "pendants", "Small symbols with a story to tell."],
] as const;

const products = [
  ["Luna Pearl Necklace", "luna-pearl-necklace", "A delicate strand for days that deserve a little extra.", "necklaces", 7590, 0, 8, true],
  ["Dainty Layer Chain", "dainty-layer-chain", "A fine chain made for your favourite combinations.", "necklaces", 4290, 0, 14, false],
  ["Golden Hour Chain", "golden-hour-chain", "A softly gleaming everyday chain.", "necklaces", 5890, 10, 9, true],
  ["Golden Hour Hoops", "golden-hour-hoops", "Lightweight hoops that feel right from morning to midnight.", "earrings", 4290, 0, 15, true],
  ["Soft Light Studs", "soft-light-studs", "A quiet glimmer, finished by hand.", "earrings", 3190, 0, 16, false],
  ["Mini Bloom Drops", "mini-bloom-drops", "A small floral detail with a little personality.", "earrings", 4890, 0, 10, false],
  ["The Sol Edit", "the-sol-edit", "A luminous everyday ring with a softly polished finish.", "rings", 6890, 10, 12, true],
  ["Everyday Signet", "everyday-signet", "A modern heirloom in a clean, sculpted silhouette.", "rings", 5290, 0, 10, true],
  ["Orbit Band", "orbit-band", "A graceful, easy-to-layer band.", "rings", 3790, 0, 18, false],
  ["Daisy Chain Bracelet", "daisy-chain-bracelet", "A fine chain with a tiny keepsake charm.", "bracelets", 3890, 0, 11, true],
  ["Golden Link Bracelet", "golden-link-bracelet", "A polished link bracelet with a comfortable fit.", "bracelets", 6290, 0, 7, false],
  ["Beaded Light Cuff", "beaded-light-cuff", "Tiny gold details create an understated glimmer.", "bracelets", 4590, 5, 12, false],
  ["Sunlit Anklet", "sunlit-anklet", "A delicate chain made for long, bright days.", "anklets", 2990, 0, 12, true],
  ["Tiny Star Anklet", "tiny-star-anklet", "A little star to keep close, wherever you go.", "anklets", 3490, 0, 10, false],
  ["Barely There Anklet", "barely-there-anklet", "A minimal finishing touch with a gentle shine.", "anklets", 2790, 0, 14, false],
  ["Keepsake Heart Pendant", "keepsake-heart-pendant", "A simple heart, made to mean something different to everyone.", "pendants", 4290, 0, 9, true],
  ["Initial Pendant", "initial-pendant", "A personal little detail for a favourite chain.", "pendants", 4990, 0, 12, false],
  ["Moonstone Drop Pendant", "moonstone-drop-pendant", "A soft, luminous stone in a graceful setting.", "pendants", 6790, 0, 6, false],
] as const;

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) throw new Error("Catalogue seed requires Supabase server settings in .env.local.");

  const supabase = createClient(url, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { error: categoryError } = await supabase.from("categories").upsert(
    categories.map(([name, slug, description], index) => ({ name, slug, description, sort_order: index + 1 })),
    { onConflict: "slug", ignoreDuplicates: true },
  );
  if (categoryError) throw new Error(`Could not seed catalogue categories (${categoryError.code ?? "unknown"}): ${categoryError.message}`);

  const { data: savedCategories, error: readError } = await supabase.from("categories").select("id,slug");
  if (readError || !savedCategories) throw new Error("Could not read catalogue categories after seeding.");
  const categoryIds = new Map(savedCategories.map((category) => [category.slug, category.id]));
  const productRows = products.map(([name, slug, description, categorySlug, price, discount_percent, stock_quantity, is_featured]) => ({
    name, slug, description, category_id: categoryIds.get(categorySlug), price, discount_percent,
    stock_quantity, images: [], is_featured, is_active: true,
  }));
  if (productRows.some((product) => !product.category_id)) throw new Error("A catalogue category is missing.");
  const { error: productError } = await supabase.from("products").upsert(productRows, { onConflict: "slug", ignoreDuplicates: true });
  if (productError) throw new Error("Could not seed catalogue products.");

  const { error: contentError } = await supabase.from("homepage_content").upsert({
    singleton: true,
    hero_headline: "Little treasures. Lasting stories.",
    hero_subheadline: "Thoughtful jewellery for all the moments that make you, you.",
    about_us_text: "We make considered, feel-good pieces that turn the everyday into something worth remembering.",
  }, { onConflict: "singleton", ignoreDuplicates: true });
  if (contentError) throw new Error("Could not seed homepage content.");

  const { error: paymentError } = await supabase.from("payment_methods").upsert([
    { name: "Card", enabled: false, icon: "credit-card" },
    { name: "UPI", enabled: false, icon: "smartphone" },
    { name: "Net Banking", enabled: false, icon: "landmark" },
    { name: "Wallet", enabled: false, icon: "wallet" },
    { name: "Cash on Delivery", enabled: true, icon: "banknote" },
  ], { onConflict: "name", ignoreDuplicates: true });
  if (paymentError) throw new Error("Could not seed payment methods.");

  const [{ count: categoryCount, error: categoryCountError }, { count: productCount, error: productCountError }] = await Promise.all([
    supabase.from("categories").select("id", { count: "exact", head: true }),
    supabase.from("products").select("id", { count: "exact", head: true }).eq("is_active", true),
  ]);
  if (categoryCountError || productCountError || (categoryCount ?? 0) < categories.length || (productCount ?? 0) < products.length) {
    throw new Error("Catalogue writes finished, but the expected active catalogue could not be verified.");
  }

  process.stdout.write(`Catalogue verified: ${categoryCount} categories, ${productCount} active products, homepage content, and payment options.\n`);
}

main().catch((error: unknown) => {
  process.stderr.write(error instanceof Error ? `${error.message}\n` : "Catalogue seed failed.\n");
  process.exitCode = 1;
});
