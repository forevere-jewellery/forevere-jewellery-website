import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/security";
import { enforceRateLimit } from "@/lib/rate-limit";
import { requireApiGoogleUser } from "@/lib/supabase/require-google-user";

const schema = z.object({ rating: z.number().int().min(1).max(5), liked: z.string().trim().max(1000).default(""), improve: z.string().trim().max(1000).default(""), recommend: z.enum(["yes", "no"]) });
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiGoogleUser(); if ("error" in ctx) return ctx.error;
  const rateLimit = await enforceRateLimit(request, "review-write", ctx.user.id, 5, 3600, 300, "Too many review submissions. Please try again later.");
  if (rateLimit) return rateLimit;
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ message: "This product could not be found." }, { status: 404 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || (!parsed.data.liked && !parsed.data.improve)) return NextResponse.json({ message: "Add a comment about the piece before submitting." }, { status: 400 });
  const { supabase, user } = ctx;
  const { data: purchase, error: purchaseError } = await supabase.from("order_items").select("id,orders!inner(user_id)").eq("product_id", id).eq("orders.user_id", user.id).limit(1).maybeSingle();
  if (purchaseError || !purchase) return NextResponse.json({ message: "Reviews are available after you have purchased this piece." }, { status: 403 });
  const comment = [`What I liked: ${parsed.data.liked || "No comment"}`, `What could be better: ${parsed.data.improve || "No comment"}`, `Would recommend: ${parsed.data.recommend === "yes" ? "Yes" : "Not yet"}`].join("\n");
  const { error } = await supabase.from("reviews").insert({ product_id: id, user_id: user.id, rating: parsed.data.rating, comment });
  if (error?.code === "23505") return NextResponse.json({ message: "You have already reviewed this piece." }, { status: 409 });
  if (error) return NextResponse.json({ message: "Your review could not be saved. Please try again." }, { status: 503 });
  return NextResponse.json({ message: "Thank you. Your review has been added." }, { status: 201 });
}
