import { NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/security";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  return NextResponse.json({ message: "Admin access is available through the verified Google account only." }, { status: 410, headers: { "Cache-Control": "no-store" } });
}
