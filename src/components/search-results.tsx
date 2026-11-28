"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
type SearchResult = { id: string; slug: string; name: string; description: string; price: number; discount_percent: number; stock_quantity: number; images: string[]; category_name: string | null; score: number };
export function SearchResults({ initialQuery }: { initialQuery: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (query.trim().length < 2) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setLoading(true); setMessage("");
      try { const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: controller.signal }); const data = await response.json(); if (!response.ok) throw new Error(data.message); setResults(data.results ?? []); setSuggestion(data.suggestion ?? null); }
      catch (error) { if (!controller.signal.aborted) setMessage(error instanceof Error ? error.message : "Search is temporarily unavailable."); }
      finally { if (!controller.signal.aborted) setLoading(false); }
    }, 220);
    return () => { window.clearTimeout(timeout); controller.abort(); };
  }, [query]);
  return <main className="catalog-page search-page"><div className="catalog-breadcrumb"><Link href="/">Home</Link><span>/</span><span>Search</span></div><div className="catalog-title"><p className="eyebrow">A LITTLE LOOKING AROUND</p><h1>Find your forever piece.</h1><p>Search our collection for a favourite.</p></div><label className="full-search">Search the collection<input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Try ‘gold hoops’" /></label>{suggestion && <p className="search-correction">Showing close matches for <strong>{suggestion}</strong></p>}{loading && <p className="catalog-count">Looking through the collection…</p>}{message && <p className="auth-message">{message}</p>}{results.length > 0 ? <div className="catalog-grid">{results.map((product) => <Link href={`/products/${product.slug}`} className="catalog-card" key={product.id}><div className="catalog-card-image" style={product.images?.[0] ? { backgroundImage: `url('${product.images[0]}')` } : undefined}><span>{product.category_name ?? "JEWELLERY"}</span></div><div className="catalog-card-details"><div><small>{product.category_name}</small><strong>{product.name}</strong></div><strong>₹{Number(product.price * (1 - product.discount_percent / 100)).toLocaleString("en-IN")}</strong></div></Link>)}</div> : !loading && query.trim().length >= 2 && !message && <div className="catalog-empty">No close matches yet. Try a different search.</div>}</main>;
}
