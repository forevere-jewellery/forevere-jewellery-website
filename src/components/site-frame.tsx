"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import { AuthPopup } from "@/components/auth-popup";
import { CartDrawer } from "@/components/cart-drawer";
import { SignOutButton } from "@/components/sign-out-button";
export function SiteFrame({ children, signedIn }: { children: React.ReactNode; signedIn: boolean }) {
  const [query, setQuery] = useState("");
  const [count, setCount] = useState(0);
  const [cartOpen, setCartOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => { if (signedIn) fetch("/api/cart").then((r) => r.ok ? r.json() : null).then((data) => data && setCount(data.count ?? 0)).catch(() => undefined); }, [signedIn]);
  return <><div className="announcement">A little something lovely: complimentary gift on orders over ₹1,500 <span>✳</span></div><header className="site-header"><button className="icon-button mobile-menu" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="site-navigation" onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X size={19} /> : <Menu size={19} />}</button><nav id="site-navigation" className={`main-nav ${menuOpen ? "is-open" : ""}`} aria-label="Main navigation"><Link href="/" onClick={() => setMenuOpen(false)}>Home</Link><Link href="/#collections" onClick={() => setMenuOpen(false)}>Shop all</Link><Link href="/about" onClick={() => setMenuOpen(false)}>Our story</Link></nav><Link href="/" className="wordmark">forevere<span>✳</span><small>JEWELLERY</small></Link><div className="header-actions"><form className="header-search" onSubmit={(e) => { e.preventDefault(); if (query.trim()) window.location.assign(`/search?q=${encodeURIComponent(query.trim())}`); }}><Search size={16} /><input aria-label="Search jewellery" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" /></form>{signedIn ? <><Link href="/wishlist" className="account-link">Saved</Link><Link href="/profile" className="account-link">My account</Link><SignOutButton className="account-link signout-link" /></> : <button className="account-link" onClick={() => setAuthOpen(true)}>Sign in</button>}<button className="bag-button" onClick={() => signedIn ? setCartOpen(true) : setAuthOpen(true)}><ShoppingBag size={18} /><span>Bag ({count})</span></button></div></header><div>{children}</div><footer className="site-footer compact-footer"><div className="footer-bottom"><span>© 2026 Forevere Jewellery</span><span>Little treasures. Lasting stories. ✳</span><a href="mailto:foreverejewellery@gmail.com">Contact us</a></div></footer><AuthPopup open={authOpen} onClose={() => setAuthOpen(false)} /><CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} onCountChange={setCount} /></>;
}


