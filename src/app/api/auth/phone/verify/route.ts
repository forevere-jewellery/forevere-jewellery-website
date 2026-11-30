import { NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/security";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  return NextResponse.json(
    { message: "Customer sign-in is available with Google only." },
    { status: 410, headers: { "Cache-Control": "no-store" } },
  );
}
