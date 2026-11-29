/** Return the configured canonical storefront origin for auth email callbacks. */
export function publicSiteOrigin(request: Request) {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      const url = new URL(configured);
      if (url.protocol === "https:" || process.env.NODE_ENV !== "production") return url.origin;
    } catch {
      // Fall back to the same-origin request when the optional URL is malformed.
    }
  }
  return new URL(request.url).origin;
}
