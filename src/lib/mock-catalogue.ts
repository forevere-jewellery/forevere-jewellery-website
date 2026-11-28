import type { StoreCategory, StoreProduct } from "@/components/storefront";
import type { Product } from "@/types/database";

export const demoCategories: StoreCategory[] = [
  { id: "demo-necklaces", slug: "necklaces", name: "Necklaces", image_url: null, sort_order: 1 },
  { id: "demo-earrings", slug: "earrings", name: "Earrings", image_url: null, sort_order: 2 },
  { id: "demo-rings", slug: "rings", name: "Rings", image_url: null, sort_order: 3 },
  { id: "demo-bracelets", slug: "bracelets", name: "Bracelets", image_url: null, sort_order: 4 },
  { id: "demo-anklets", slug: "anklets", name: "Anklets", image_url: null, sort_order: 5 },
  { id: "demo-pendants", slug: "pendants", name: "Pendants", image_url: null, sort_order: 6 },
];

const records = [
  ["luna-pearl-necklace", "Luna Pearl Necklace", "A delicate strand for days that deserve a little extra.", "Necklaces", 7590, 0],
  ["dainty-layer-chain", "Dainty Layer Chain", "A fine chain made for your favourite combinations.", "Necklaces", 4290, 0],
  ["golden-hour-chain", "Golden Hour Chain", "A softly gleaming everyday chain.", "Necklaces", 5890, 10],
  ["golden-hour-hoops", "Golden Hour Hoops", "Lightweight hoops that feel right from morning to midnight.", "Earrings", 4290, 0],
  ["soft-light-studs", "Soft Light Studs", "A quiet glimmer, finished by hand.", "Earrings", 3190, 0],
  ["mini-bloom-drops", "Mini Bloom Drops", "A small floral detail with a little personality.", "Earrings", 4890, 0],
  ["the-sol-edit", "The Sol Edit", "A luminous everyday ring with a softly polished finish.", "Rings", 6890, 10],
  ["everyday-signet", "Everyday Signet", "A modern heirloom in a clean, sculpted silhouette.", "Rings", 5290, 0],
  ["daisy-chain-bracelet", "Daisy Chain Bracelet", "A fine chain with a tiny keepsake charm.", "Bracelets", 3890, 0],
  ["golden-link-bracelet", "Golden Link Bracelet", "A polished link bracelet with a comfortable fit.", "Bracelets", 6290, 0],
  ["sunlit-anklet", "Sunlit Anklet", "A delicate chain made for long, bright days.", "Anklets", 2990, 0],
  ["keepsake-heart-pendant", "Keepsake Heart Pendant", "A simple heart, made to mean something different to everyone.", "Pendants", 4290, 0],
] as const;

export const demoProducts: StoreProduct[] = records.map(([slug, name, description, kind, price, discount_percent], index) => ({
  id: `demo-product-${index + 1}`, slug, name, description, kind, price, discount_percent,
  stock_quantity: 8 + (index % 7), images: [], is_featured: index % 3 === 0,
}));

export function findDemoProduct(slug: string): Product & { categories: { name: string; slug: string } } | null {
  const item = demoProducts.find((product) => product.slug === slug);
  if (!item) return null;
  return {
    id: item.id, name: item.name, slug: item.slug, description: item.description,
    category_id: demoCategories.find((category) => category.name === item.kind)?.id ?? null,
    price: item.price, discount_percent: item.discount_percent, stock_quantity: item.stock_quantity,
    images: [], video_url: null, is_featured: item.is_featured, is_active: true,
    created_at: "2026-01-01T00:00:00.000Z", updated_at: "2026-01-01T00:00:00.000Z",
    categories: { name: item.kind, slug: item.kind.toLowerCase() },
  };
}
