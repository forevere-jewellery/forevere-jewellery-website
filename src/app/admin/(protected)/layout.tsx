import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { AdminSignOut } from "@/components/admin-signout";
import "../admin.css";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { user } = await requireAdmin();
  return <div className="admin-shell"><aside className="admin-sidebar"><Link href="/admin" className="admin-brand">Forevere<span>✳</span><small>ADMIN STUDIO</small></Link><nav aria-label="Admin navigation"><Link href="/admin">Overview</Link><Link href="/admin/products">Products</Link><Link href="/admin/categories">Categories</Link><Link href="/admin/orders">Orders</Link><Link href="/admin/feedback">Customer feedback</Link><Link href="/admin/offers">Coupons & offers</Link><Link href="/admin/tiers">Spend discounts</Link><Link href="/admin/homepage">Homepage content</Link><Link href="/admin/payments">Payment methods</Link><Link href="/admin/loyalty">Loyalty points</Link><Link href="/admin/analytics">Analytics</Link></nav><div className="admin-sidebar-bottom"><span>{user.email}</span><AdminSignOut /></div></aside><main className="admin-content">{children}</main></div>;
}


