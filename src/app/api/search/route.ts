import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { consumeRateLimit } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  const query = z.string().trim().min(2).max(80).regex(/^[\p{L}\p{N}\s'’-]+$/u).safeParse(request.nextUrl.searchParams.get("q"));
  if (!query.success) return NextResponse.json({ message: "Enter at least two letters or numbers to search." }, { status: 400 });
  if (!await consumeRateLimit(request, "search", query.data.toLowerCase(), 30, 60, 60)) return NextResponse.json({ message: "Please slow down and try again shortly." }, { status: 429 });
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ results: [], term: query.data, suggestion: null });
  const { data, error } = await supabase.rpc("search_products", { p_query: query.data });
  if (error) return NextResponse.json({ message: "Search is temporarily unavailable." }, { status: 503 });
  const results = data ?? [];
  const first = results[0];
  const suggestion = first && !first.name.toLowerCase().includes(query.data.toLowerCase()) ? first.name : null;
  return NextResponse.json({ results, term: query.data, suggestion });
}
