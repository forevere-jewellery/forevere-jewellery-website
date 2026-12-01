"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight, Heart, Menu, Search, ShoppingBag, Sparkles, X } from "lucide-react";
import { AuthPopup } from "@/components/auth-popup";
import { CartDrawer } from "@/components/cart-drawer";
import { SignOutButton } from "@/components/sign-out-button";

export type StoreProduct = { id: string; slug: string; name: string; description: string; kind: string; price: number; discount_percent: number; stock_quantity: number; images: string[]; is_featured: boolean };
export type StoreCategory = { id: string; slug: string; name: string; image_url: string | null; sort_order: number };
const money = (value: number) => `₹${value.toLocaleString("en-IN")}`;
const collectionPhotos: Record<string, string> = {
  rings: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1000&q=82",
  necklaces: "https://images.unsplash.com/photo-1708220040954-a89dd8317a9e?auto=format&fit=crop&w=1000&q=82",
  earrings: "https://images.unsplash.com/photo-1689775701503-9e31125f0183?auto=format&fit=crop&w=1000&q=82",
  bracelets: "https://images.unsplash.com/photo-1708220040856-131e4f86a1aa?auto=format&fit=crop&w=1000&q=82",
  anklets: "https://images.unsplash.com/photo-1708220040856-131e4f86a1aa?auto=format&fit=crop&w=1000&q=82",
  pendants: "https://images.unsplash.com/photo-1708220040954-a89dd8317a9e?auto=format&fit=crop&w=1000&q=82",
};
const photoFor = (kind: string) => collectionPhotos[kind.toLowerCase()] ?? collectionPhotos.rings;

export function Storefront({ products, categories, heroImage, heroHeadline, heroSubheadline, aboutText, signedIn, demoMode = false }: { products: StoreProduct[]; categories: StoreCategory[]; heroImage?: string | null; heroHeadline?: string | null; heroSubheadline?: string | null; aboutText?: string | null; signedIn: boolean; demoMode?: boolean }) {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All pieces");
  const [bagCount, setBagCount] = useState(0);
  const [wishlistIds, setWishlistIds] = useState<Set<string>>(() => new Set());
  const [notice, setNotice] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    if (!signedIn) return;
    fetch("/api/cart").then((response) => response.ok ? response.json() : null).then((data) => { if (data) setBagCount(data.count ?? 0); }).catch(() => undefined);
    fetch("/api/wishlist").then((response) => response.ok ? response.json() : null).then((data) => {
      if (data?.items) setWishlistIds(new Set(data.items.map((item: { product_id: string }) => item.product_id)));
    }).catch(() => undefined);
  }, [signedIn]);

  const categoryNames = useMemo(() => ["All pieces", ...categories.map((category) => category.name)], [categories]);
  const visibleProducts = useMemo(() => products.filter((product) => {
    const matchesQuery = `${product.name} ${product.kind}`.toLowerCase().includes(query.toLowerCase());
    const matchesCategory = activeCategory === "All pieces" || product.kind === activeCategory;
    return matchesQuery && matchesCategory;
  }), [activeCategory, products, query]);

  async function addToBag(productId: string) {
    if (!signedIn) { setAuthOpen(true); return; }
    const response = await fetch("/api/cart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId, quantity: 1 }) });
    const data = await response.json();
    if (!response.ok) { setNotice(data.message ?? "That piece could not be added right now."); window.setTimeout(() => setNotice(""), 2600); return; }
    setBagCount(data.count ?? 0); setCartOpen(true);
  }

  async function toggleWishlist(productId: string) {
    if (!signedIn) { setAuthOpen(true); return; }
    const wasSaved = wishlistIds.has(productId);
    const response = await fetch("/api/wishlist", {
      method: wasSaved ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId }),
    });
    const data = await response.json();
    if (!response.ok) {
      if (response.status === 401) setAuthOpen(true);
      setNotice(data.message ?? "Your saved pieces could not be updated.");
    } else {
      setWishlistIds((current) => {
        const updated = new Set(current);
        if (wasSaved) updated.delete(productId); else updated.add(productId);
        return updated;
      });
      setNotice(wasSaved ? "Removed from your saved pieces." : "Saved to your wishlist.");
    }
    window.setTimeout(() => setNotice(""), 2600);
  }

  return (
    <>
      <div className="announcement">A little something lovely: complimentary gift on orders over ₹1,500 <span>✳</span></div>
      {demoMode && <div className="demo-notice" role="status">SAMPLE CATALOGUE · Demo pieces for preview; connect Supabase to manage live products.</div>}
      <header className="site-header">
        <button className="icon-button mobile-menu" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="store-navigation" onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X /> : <Menu />}</button>
        <nav id="store-navigation" className={`main-nav ${menuOpen ? "is-open" : ""}`} aria-label="Main navigation">
          <a href="#collections" onClick={() => setMenuOpen(false)}>Shop all</a>
          <a href="#new-arrivals" onClick={() => setMenuOpen(false)}>New in</a>
          <a href="#story" onClick={() => setMenuOpen(false)}>Our story</a>
        </nav>
        <Link href="/" className="wordmark" aria-label="Forevere Jewellery home">forevere<span>✳</span><small>JEWELLERY</small></Link>
        <div className="header-actions">
          <form className="header-search" onSubmit={(event) => { event.preventDefault(); if (query.trim()) window.location.assign(`/search?q=${encodeURIComponent(query.trim())}`); }}>
            <Search size={17} strokeWidth={1.5} />
            <input aria-label="Search jewellery" placeholder="Search" value={query} onChange={(event) => setQuery(event.target.value)} />
          </form>
          {signedIn ? <><Link className="account-link" href="/wishlist">Saved</Link><Link className="account-link" href="/profile">My account</Link><SignOutButton className="account-link signout-link" /></> : <button className="account-link" onClick={() => setAuthOpen(true)}>Sign in</button>}
          <button className="bag-button" onClick={() => signedIn ? setCartOpen(true) : setAuthOpen(true)} aria-label={`Shopping bag, ${bagCount} items`}><ShoppingBag size={19} strokeWidth={1.5} /><span>Bag ({bagCount})</span></button>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow"><Sparkles size={14} /> MADE TO BE KEPT</p>
            <h1>{(heroHeadline || "Little treasures. Lasting stories.").split(". ")[0]}.<br /><em>{(heroHeadline || "Little treasures. Lasting stories.").split(". ").slice(1).join(". ")}</em></h1>
            <p className="hero-intro">{heroSubheadline || "Thoughtful jewellery for all the moments that make you, you."}</p>
            <a className="button button-dark" href="#collections">Discover the collection <ArrowRight size={16} /></a>
            <div className="hero-note"><span className="note-line" /> Designed with love, worn your way</div>
          </div>
          <div className="hero-photo" style={heroImage ? { backgroundImage: `url('${heroImage}')` } : undefined} role="img" aria-label="Elegant gold jewellery on a warm cream background">
            <div className="hero-stamp"><span>FOREVERE</span><span>EVERYDAY, ELEVATED</span><span>✳</span></div>
            <div className="hero-caption">THE EVERYDAY HEIRLOOMS · 01</div>
          </div>
          <a className="scroll-cue" href="#collections"><ArrowDown size={15} /> SCROLL TO EXPLORE</a>
        </section>

        <section className="category-section" id="collections">
          <div className="section-heading">
            <div><p className="eyebrow">FIND YOUR FOREVERE</p><h2>A piece for <em>every you.</em></h2></div>
            <a className="text-link" href="#new-arrivals">Explore all <ArrowRight size={15} /></a>
          </div>
          <div className="category-grid">
            {categories.map((category, index) => <Link href={`/categories/${category.slug}`} className="category-card" key={category.id} onClick={() => setActiveCategory(category.name)}>
              <div className="category-image" style={{ backgroundImage: `url('${category.image_url || photoFor(category.slug)}')` }}><span>0{index + 1}</span></div>
              <div className="category-label"><span>{category.name}</span><ArrowRight size={16} /></div>
            </Link>)}
          </div>
        </section>

        <section className="products-section" id="new-arrivals">
          <div className="section-heading products-heading">
            <div><p className="eyebrow">THE GOOD THINGS</p><h2>Little <em>love notes.</em></h2></div>
            <p className="section-aside">The pieces you’ll reach for, again and again.</p>
          </div>
          <div className="filter-row" aria-label="Filter products">
            {categoryNames.map((category) => <button className={`filter-chip ${activeCategory === category ? "selected" : ""}`} key={category} onClick={() => setActiveCategory(category)}>{category}</button>)}
          </div>
          {visibleProducts.length ? <div className="product-grid">
            {visibleProducts.map((product) => <article className="product-card" key={product.id}>
              <div className="product-media">
                <Link href={`/products/${product.slug}`} className="product-image" style={{ backgroundImage: `url('${product.images?.[0] || photoFor(product.kind)}')` }} aria-label={`View ${product.name}`}>
                  {product.is_featured && <span className="product-tag">FOREVERE FAVOURITE</span>}
                </Link>
                <button className={`wishlist-button${wishlistIds.has(product.id) ? " is-saved" : ""}`} aria-label={`${wishlistIds.has(product.id) ? "Remove" : "Save"} ${product.name} ${wishlistIds.has(product.id) ? "from" : "to"} your wishlist`} aria-pressed={wishlistIds.has(product.id)} onClick={() => void toggleWishlist(product.id)}><Heart size={18} strokeWidth={1.5} fill={wishlistIds.has(product.id) ? "currentColor" : "none"} /></button>
                <button className="quick-add" onClick={() => void addToBag(product.id)}>Add to bag <span aria-hidden="true">+</span></button>
              </div>
              <div className="product-info"><div className="product-copy"><p className="product-kind">{product.kind}</p><h3><Link href={`/products/${product.slug}`}>{product.name}</Link></h3></div><div className="product-price"><strong>{money(product.price * (1 - product.discount_percent / 100))}</strong>{product.discount_percent > 0 && <del>{money(product.price)}</del>}</div></div>
            </article>)}
          </div> : <p className="empty-products">No pieces found. Try another search.</p>}
          <div className="center-link"><a className="button button-outline" href="#collections">View all jewellery <ArrowRight size={15} /></a></div>
        </section>

        <section className="story-section" id="story">
          <div className="story-photo" style={heroImage ? { backgroundImage: `url('${heroImage}')` } : undefined} role="img" aria-label="A close-up of delicate gold jewellery"></div>
          <div className="story-copy"><p className="eyebrow">A LITTLE ABOUT US</p><h2>Jewellery for the <em>feeling of forever.</em></h2><p>{aboutText || "Some things are too lovely to save for later. We make considered, feel-good pieces that turn the everyday into something worth remembering."}</p><a href="/about" className="text-link">Our story, in a nutshell <ArrowRight size={15} /></a><span className="story-star">✳</span></div>
        </section>

        <section className="promise-strip"><div><span>✳</span><p>Thoughtfully made</p></div><div><span>♡</span><p>Made for gifting</p></div><div><span>↺</span><p>3-day returns</p></div><div><span>✧</span><p>Free shipping from ₹499</p></div></section>
      </main>

      <footer className="site-footer">
        <div className="footer-main"><div className="footer-brand"><Link href="/" className="wordmark">forevere<span>✳</span><small>JEWELLERY</small></Link><p>Little treasures for your forever moments.</p><form className="newsletter" onSubmit={(event) => { event.preventDefault(); setNotice("Newsletter sign-up is not active yet. Please check back soon."); }}><label htmlFor="newsletter-email">A love note, now and then.</label><div><input id="newsletter-email" type="email" placeholder="Your email address" required /><button aria-label="Subscribe"><ArrowRight size={17} /></button></div></form></div><div className="footer-links"><div><h4>EXPLORE</h4><a href="#collections">Shop all</a><a href="#new-arrivals">New in</a><a href="#story">Our story</a></div><div><h4>HERE TO HELP</h4><a href="/contact">Contact</a><a href="/shipping">Shipping & returns</a><a href="/faq">FAQs</a></div><div><h4>THE DETAILS</h4><a href="/privacy">Privacy</a><a href="/terms">Terms of service</a><a href="mailto:foreverejewellery@gmail.com?subject=Feedback%20%2F%20Complaint%20%E2%80%94%20Forevere%20Jewellery">Feedback / complaints</a></div></div></div>
        <div className="footer-bottom"><span>© 2026 Forevere Jewellery</span><span>Made for the moments that matter ✳</span><span>India · INR ₹</span></div>
      </footer>
      {notice && <div role="status" className="toast"><span>✳</span>{notice}<button onClick={() => setNotice("")} aria-label="Dismiss"><X size={15} /></button></div>}
      <AuthPopup open={authOpen} onClose={() => setAuthOpen(false)} />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} onCountChange={setBagCount} />
    </>
  );
}
