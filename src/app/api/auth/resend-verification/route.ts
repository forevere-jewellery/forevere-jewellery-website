import { NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/security";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  return NextResponse.json({ message: "Email verification is handled by Google sign-in." }, { status: 410, headers: { "Cache-Control": "no-store" } });
}
