"use client";
import { useState } from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { AuthPopup } from "@/components/auth-popup";
import { CartDrawer } from "@/components/cart-drawer";
import { ProductReviewForm } from "@/components/product-review-form";
import type { Product, Review } from "@/types/database";
type ProductWithCategory = Product & { categories: { name: string; slug: string } | null };
export function ProductDetail({ product, reviews, signedIn, currentUserId }: { product: ProductWithCategory; reviews: Review[]; signedIn: boolean; currentUserId?: string }) {
  const [quantity, setQuantity] = useState(1);
  const [imageIndex, setImageIndex] = useState(0);
  const [authOpen, setAuthOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [, setBagCount] = useState(0);
  const [notice, setNotice] = useState("");
  const price = product.price * (1 - product.discount_percent / 100);
  async function add() {
    if (!signedIn) { setAuthOpen(true); return; }
    const response = await fetch("/api/cart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId: product.id, quantity }) });
    const data = await response.json();
    if (!response.ok) { setNotice(data.message ?? "That piece could not be added right now."); window.setTimeout(() => setNotice(""), 2500); return; }
    setBagCount(data.count ?? 0); setCartOpen(true);
  }
  const average = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0;
  return <main className="product-page"><div className="catalog-breadcrumb"><Link href="/">Home</Link><span>/</span><Link href={`/categories/${product.categories?.slug ?? ""}`}>{product.categories?.name ?? "Jewellery"}</Link><span>/</span><span>{product.name}</span></div><div className="product-detail-grid"><div className="product-gallery"><div className="product-gallery-main" style={product.images?.[imageIndex] ? { backgroundImage: `url('${product.images[imageIndex]}')` } : undefined}><span>FOREVERE · EVERYDAY, ELEVATED</span></div>{product.images.length > 1 && <div className="product-thumbnails">{product.images.map((image, index) => <button key={image} className={index === imageIndex ? "active" : ""} style={{ backgroundImage: `url('${image}')` }} aria-label={`View image ${index + 1}`} onClick={() => setImageIndex(index)} />)}</div>}{product.video_url && <video controls preload="metadata" src={product.video_url} className="product-video" />}</div><section className="product-buy"><p className="eyebrow">{product.categories?.name ?? "FOREVERE JEWELLERY"}</p><h1>{product.name}</h1><div className="product-detail-rating"><span>{reviews.length ? "★".repeat(Math.round(average)) + "☆".repeat(5 - Math.round(average)) : "☆☆☆☆☆"}</span><a href="#reviews">{reviews.length ? `${reviews.length} reviews` : "Be the first to review"}</a></div><div className="product-detail-price"><strong>₹{price.toLocaleString("en-IN")}</strong>{product.discount_percent > 0 && <><del>₹{Number(product.price).toLocaleString("en-IN")}</del><span>{product.discount_percent}% off</span></>}</div><p className="product-description">{product.description}</p><p className={`stock-status ${product.stock_quantity > 0 ? "available" : "sold-out"}`}>{product.stock_quantity > 0 ? product.stock_quantity < 5 ? `Only ${product.stock_quantity} left` : "In stock, ready to be yours" : "Currently out of stock"}</p><div className="product-buy-actions"><div className="quantity-stepper"><button aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity((value) => Math.max(1, value - 1))}><Minus size={14} /></button><span>{quantity}</span><button aria-label="Increase quantity" disabled={quantity >= product.stock_quantity} onClick={() => setQuantity((value) => Math.min(product.stock_quantity, value + 1))}><Plus size={14} /></button></div><button className="button button-dark add-to-bag" disabled={product.stock_quantity < 1} onClick={() => void add()}><ShoppingBag size={16} /> Add to bag</button></div><div className="product-help"><p>✳ Free shipping on orders ₹499 or more; ₹100 below</p><p>↺ 3-day returns; customer pays return courier charges</p><p>♡ A lovely gift, ready to give</p></div><div className="product-description-more"><h2>A little more about this piece</h2><p>{product.description}</p></div></section></div><section className="product-reviews" id="reviews"><p className="eyebrow">KIND WORDS</p><h2>Notes from our customers</h2><p>{reviews.length ? `${average.toFixed(1)} out of 5 · ${reviews.length} reviews` : "There are no reviews yet. Your note could be the first."}</p>{reviews.map((review) => <article key={review.id}><span>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</span><p>{review.comment}</p><small>{new Date(review.created_at).toLocaleDateString("en-IN")}</small></article>)}{signedIn ? <div className="product-review-compose"><h3>Share your experience</h3><p>Reviews are open to customers who have purchased this piece.</p><ProductReviewForm productId={product.id} alreadyReviewed={reviews.some((review) => review.user_id === currentUserId)} /></div> : <p className="review-signin-note">Sign in to share a review after your purchase.</p>}</section>{notice && <div className="toast" role="status"><span>✳</span>{notice}</div>}<AuthPopup open={authOpen} onClose={() => setAuthOpen(false)} /><CartDrawer open={cartOpen} onClose={() => setAuthOpen(false)} onCountChange={setBagCount} /></main>;
}

