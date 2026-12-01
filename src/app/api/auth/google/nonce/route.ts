import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/security";
import { enforceRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const rateLimit = await enforceRateLimit(request, "google-nonce", "request", 30, 60, 60, "Too many sign-in attempts. Please wait before trying again.");
  if (rateLimit) return rateLimit;
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!clientId) return NextResponse.json({ message: "Google sign-in is not configured yet." }, { status: 503, headers: { "Cache-Control": "no-store" } });

  const nonce = randomBytes(32).toString("base64url");
  const hashedNonce = createHash("sha256").update(nonce).digest("hex");
  const response = NextResponse.json({ clientId, nonce: hashedNonce }, { headers: { "Cache-Control": "no-store" } });
  response.cookies.set("fj_google_nonce", nonce, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api/auth/google",
    maxAge: 300,
  });
  return response;
}
