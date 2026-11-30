export type UserRole = "customer" | "admin";
export type OrderStatus = "placed" | "processing" | "shipped" | "out_for_delivery" | "delivered" | "cancelled";

export type UserProfile = {
  id: string; full_name: string | null; phone: string | null; phone_verified: boolean; role: UserRole;
  loyalty_points: number; referral_code: string; referred_by: string | null; created_at: string;
};
export type Category = { id: string; name: string; slug: string; description: string; image_url: string | null; sort_order: number; created_at: string };
export type Product = {
  id: string; name: string; slug: string; description: string; category_id: string | null; price: number;
  discount_percent: number; stock_quantity: number; images: string[]; video_url: string | null;
  is_featured: boolean; is_active: boolean; created_at: string; updated_at: string;
};
export type Address = { id: string; user_id: string; label: string; full_name: string; phone: string; line1: string; line2: string | null; city: string; state: string; pincode: string; is_default: boolean; created_at: string };
export type Cart = { id: string; user_id: string; updated_at: string };
export type CartItem = { id: string; cart_id: string; product_id: string; quantity: number };
export type Order = {
  id: string; order_number: string; idempotency_key: string; user_id: string; status: OrderStatus;
  subtotal: number; discount_amount: number; coupon_code: string | null; shipping_address_id: string | null;
  shipping_address_snapshot: Record<string, unknown>; payment_method: string; payment_status: string; total: number;
  is_gift: boolean; gift_message: string | null; created_at: string;
};
export type OrderItem = { id: string; order_id: string; product_id: string | null; product_name_snapshot: string; price_snapshot: number; quantity: number };
export type Coupon = { id: string; code: string; discount_percent: number | null; discount_amount: number | null; min_order_value: number; max_uses: number | null; times_used: number; active: boolean; expires_at: string | null; created_at: string };
export type SpendDiscountTier = { id: string; min_spend: number; discount_percent: number };
export type Offer = { id: string; title: string; description: string; bank_or_payment_method: string | null; discount_detail: string; image_url: string | null; active: boolean; sort_order: number };
export type PointsSettings = { id: boolean; points_per_currency_unit: number; point_name_singular: string; point_name_plural: string; point_to_coupon_conversion_rules: unknown[] };
export type PointsLedgerEntry = { id: string; user_id: string; points: number; reason: string; order_id: string | null; created_at: string };
export type RedeemableCoupon = { id: string; points_cost: number; coupon_id: string };
export type Review = { id: string; product_id: string; user_id: string; rating: number; comment: string; created_at: string };
export type WishlistItem = { user_id: string; product_id: string; created_at: string };
export type AdminAuditLog = { id: string; admin_id: string | null; action: string; table_name: string; record_id: string | null; details: Record<string, unknown>; created_at: string };
export type HomepageContent = { singleton: boolean; hero_image: string | null; hero_headline: string; hero_subheadline: string; about_us_text: string; updated_at: string };
export type PaymentMethod = { id: string; name: string; enabled: boolean; icon: string | null };
