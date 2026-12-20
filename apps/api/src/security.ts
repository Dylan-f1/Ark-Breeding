import type { MiddlewareHandler } from "hono";
import { bodyLimit } from "hono/body-limit";
import { createMiddleware } from "hono/factory";
import { secureHeaders } from "hono/secure-headers";
import type { AppEnv } from "./env";

/**
 * Largest request body accepted (ENF-02, R-05). The biggest honest request is a save of 90
 * creatures (MAX_CREATURES_PER_SAVE), about 150 kB of JSON: 1 MB leaves a wide margin.
 */
export const MAX_BODY_BYTES = 1024 * 1024;

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF, on top of the SameSite=Lax session cookie: true when a browser says a request that
 * changes data comes from another site.
 * - Sec-Fetch-Site (sent by every supported browser, ENF-03): only "same-origin" passes.
 * - Without it, Origin must be the API's own origin.
 * - Neither header: not a browser (tests, curl), which cannot ride on a player's cookie.
 * Origin alone is not enough in dev: behind the Vite proxy the page is on :5173 and the API sees :8787,
 * but the browser still sends Sec-Fetch-Site: same-origin, which is checked first.
 */
export function isCrossSiteWrite(
  method: string,
  headers: { secFetchSite?: string | null; origin?: string | null },
  requestUrl: string,
): boolean {
  if (SAFE_METHODS.has(method.toUpperCase())) return false;
  if (headers.secFetchSite) return headers.secFetchSite !== "same-origin";
  if (headers.origin) return headers.origin !== new URL(requestUrl).origin;
  return false;
}

export const csrfProtection = createMiddleware<AppEnv>(async (c, next) => {
  const crossSite = isCrossSiteWrite(
    c.req.method,
    { secFetchSite: c.req.header("sec-fetch-site"), origin: c.req.header("origin") },
    c.req.url,
  );
  if (crossSite) return c.json({ error: "cross_site_request" }, 403);
  await next();
});

export const limitBody: MiddlewareHandler<AppEnv> = bodyLimit({
  maxSize: MAX_BODY_BYTES,
  onError: (c) => c.json({ error: "body_too_large" }, 413),
});

/**
 * Headers of the API responses: the static pages get theirs from apps/web/public/_headers, which
 * does not cover /api/* (the Worker answers first). HSTS without includeSubDomains: it must not
 * bind the other subdomains of wayofark.com (D-45). No host is written here.
 */
export const apiSecureHeaders: MiddlewareHandler<AppEnv> = secureHeaders({
  contentSecurityPolicy: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
  strictTransportSecurity: "max-age=31536000",
  xFrameOptions: "DENY",
  // no window of the site is opened by an API response: nothing to isolate
  crossOriginOpenerPolicy: false,
});

/** Answers of the API carry players' data: never kept by the browser or a shared cache. */
export const noStore = createMiddleware<AppEnv>(async (c, next) => {
  await next();
  if (!c.res.headers.has("Cache-Control")) c.res.headers.set("Cache-Control", "no-store");
});
