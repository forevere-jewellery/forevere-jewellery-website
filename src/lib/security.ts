import { z } from "zod";
export { isCommonPassword } from "@/lib/password-policy";

export const emailSchema = z.string().trim().toLowerCase().email().max(254);
export const strongPasswordSchema = z.string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Password is too long.")
  .regex(/[a-z]/, "Add a lowercase letter.")
  .regex(/[A-Z]/, "Add an uppercase letter.")
  .regex(/[0-9]/, "Add a number.")
  .regex(/[^A-Za-z0-9]/, "Add a symbol.");

export function safeNextPath(value: string | null, fallback = "/") {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  try {
    const parsed = new URL(value, "https://forevere.invalid");
    return parsed.origin === "https://forevere.invalid" ? `${parsed.pathname}${parsed.search}${parsed.hash}` : fallback;
  } catch {
    return fallback;
  }
}

export function isSameOriginRequest(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0].trim();
    const host = forwardedHost || request.headers.get("host");
    const forwardedProtocol = request.headers.get("x-forwarded-proto")?.split(",")[0].trim();
    const protocol = forwardedProtocol || new URL(request.url).protocol.slice(0, -1);
    const expectedOrigin = host ? new URL(`${protocol}://${host}`).origin : new URL(request.url).origin;
    return new URL(origin).origin === expectedOrigin;
  } catch { return false; }
}
