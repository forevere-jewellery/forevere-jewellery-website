import Link from "next/link";

export default function AdminHome() {
  return <><p className="admin-page-intro">FOREVERE · STORE WORKSPACE</p><h1 className="admin-page-title">A good day to make things lovely.</h1><p className="admin-page-intro">Your store overview will appear here once your Supabase catalogue and orders are connected.</p><div className="admin-card-grid"><Link className="admin-card" href="/admin/products"><span>CATALOGUE</span><strong>Manage pieces</strong></Link><Link className="admin-card" href="/admin/orders"><span>FULFILMENT</span><strong>View orders</strong></Link><Link className="admin-card" href="/admin/homepage"><span>STOREFRONT</span><strong>Edit homepage</strong></Link></div></>;
}
