import { NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/security";

const message = "Google sign-in is currently unavailable. Please sign in with your email and password.";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  return NextResponse.json({ message }, { status: 503, headers: { "Cache-Control": "no-store" } });
}
