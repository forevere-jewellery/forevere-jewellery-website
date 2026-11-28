import { NextResponse } from "next/server";
import { z } from "zod";
import { isSameOriginRequest } from "@/lib/security";
import { requireApiAdmin, writeAdminAudit } from "@/lib/supabase/require-api-admin";
const managed = (value: string | null) => { if (!value) return true; try { const base = process.env.NEXT_PUBLIC_SUPABASE_URL; return Boolean(base && new URL(value).origin === new URL(base).origin && new URL(value).pathname.includes("/storage/v1/object/public/product-media/")); } catch { return false; } };
export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const ctx = await requireApiAdmin(); if ("error" in ctx) return ctx.error;
  const parsed = z.object({ heroImage: z.string().url().nullable(), heroHeadline: z.string().trim().min(3).max(140), heroSubheadline: z.string().trim().max(300), aboutUsText: z.string().trim().max(10000) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success || !managed(parsed.data.heroImage)) return NextResponse.json({ message: "Check the homepage content and uploaded image." }, { status: 400 });
  const { error } = await ctx.admin.from("homepage_content").upsert({ singleton: true, hero_image: parsed.data.heroImage, hero_headline: parsed.data.heroHeadline, hero_subheadline: parsed.data.heroSubheadline, about_us_text: parsed.data.aboutUsText, updated_at: new Date().toISOString() }, { onConflict: "singleton" });
  if (error) return NextResponse.json({ message: "Homepage content could not be saved." }, { status: 400 });
  try { await writeAdminAudit(ctx.admin, ctx.user.id, "update", "homepage_content", "true", { changedFields: Object.keys(parsed.data) }); }
  catch { return NextResponse.json({ message: "Content was saved, but its audit record could not be written." }, { status: 503 }); }
  return NextResponse.json({ saved: true });
}
