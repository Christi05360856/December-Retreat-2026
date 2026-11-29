/* Small helpers that protect POST/PATCH/DELETE routes. */

/*
  CSRF protection: the browser always sends an Origin header on these
  requests. It must match the host that is serving the site.
*/
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/* The public address of the site, with no trailing slash. */
export function siteUrl(request: Request): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (fromEnv && /^https?:\/\//i.test(fromEnv)) return fromEnv;
  return new URL(request.url).origin;
}
