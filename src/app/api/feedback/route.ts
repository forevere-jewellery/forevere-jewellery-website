import { NextResponse } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/security";
import { requireApiGoogleUser } from "@/lib/supabase/require-google-user";

const schema = z.object({ rating: z.number().int().min(1).max(5), liked: z.string().trim().max(2000).default(""), disliked: z.string().trim().max(2000).default(""), requestedStyles: z.string().trim().max(2000).default("") });
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Check your feedback and try again." }, { status: 400 });
  if (!parsed.data.liked && !parsed.data.disliked && !parsed.data.requestedStyles) return NextResponse.json({ message: "Please share at least one comment before sending." }, { status: 400 });
  const ctx = await requireApiGoogleUser(); if ("error" in ctx) return ctx.error;
  const { supabase, user } = ctx;
  const { error } = await supabase.from("customer_feedback").insert({ user_id: user.id, experience_rating: parsed.data.rating, liked: parsed.data.liked, disliked: parsed.data.disliked, requested_styles: parsed.data.requestedStyles });
  if (error) return NextResponse.json({ message: "Feedback could not be saved. Please try again shortly." }, { status: 503 });
  return NextResponse.json({ message: "Thank you. Your feedback has been sent." }, { status: 201 });
}
