import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { isSameOriginRequest } from "@/lib/security";
import { requireApiAdmin, writeAdminAudit } from "@/lib/supabase/require-api-admin";

const allowed = new Map([["image/jpeg", "jpg"], ["image/png", "png"], ["image/webp", "webp"], ["video/mp4", "mp4"]]);
function matchesSignature(type: string, bytes: Uint8Array) {
  if (type === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === "image/png") return bytes.slice(0, 8).join(",") === "137,80,78,71,13,10,26,10";
  if (type === "image/webp") return String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  if (type === "video/mp4") return String.fromCharCode(...bytes.slice(4, 8)) === "ftyp";
  return false;
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const context = await requireApiAdmin(); if ("error" in context) return context.error;
  let form: FormData;
  try { form = await request.formData(); } catch { return NextResponse.json({ message: "Choose a valid media file." }, { status: 400 }); }
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ message: "Choose a valid media file." }, { status: 400 });
  const extension = allowed.get(file.type);
  if (!extension || file.size < 1 || file.size > 10 * 1024 * 1024) return NextResponse.json({ message: "Use a JPG, PNG, WebP or MP4 file up to 10 MB." }, { status: 400 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!matchesSignature(file.type, bytes)) return NextResponse.json({ message: "That file does not match its file type." }, { status: 400 });
  const path = `${context.user.id}/${randomUUID()}.${extension}`;
  const { error } = await context.admin.storage.from("product-media").upload(path, bytes, { contentType: file.type, cacheControl: "3600", upsert: false });
  if (error) return NextResponse.json({ message: "Media could not be uploaded." }, { status: 503 });
  const { data } = context.admin.storage.from("product-media").getPublicUrl(path);
  try { await writeAdminAudit(context.admin, context.user.id, "upload", "storage.product-media", path, { contentType: file.type, size: file.size }); }
  catch { await context.admin.storage.from("product-media").remove([path]); return NextResponse.json({ message: "Media was not kept because its audit record could not be saved." }, { status: 503 }); }
  return NextResponse.json({ url: data.publicUrl }, { status: 201 });
}
