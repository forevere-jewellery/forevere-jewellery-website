import "server-only";
import { NextResponse } from "next/server";

export function authEmailUnavailableResponse() {
  const deliveryConfigured = process.env.AUTH_EMAIL_DELIVERY_ENABLED === "true";
  const localDevelopment = process.env.NODE_ENV !== "production" && process.env.VERCEL_ENV !== "preview";
  if (deliveryConfigured || localDevelopment) return null;

  return NextResponse.json(
    { message: "Email delivery isn't configured yet, so verification and password-reset links can't be sent. Please try again later." },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}
