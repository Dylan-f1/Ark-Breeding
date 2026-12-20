/**
 * The one place that knows the public address of the site (ENF-05: canonical links, Open Graph,
 * sitemap, robots.txt). Plain TypeScript with no `import.meta`, so that react-router.config.ts
 * (Node, at build time) and the app (Vite) read the same value.
 *
 * D-45: the main address is https://wayofark.com; the Worker redirects www, wayofark.fr and the
 * workers.dev address to it (apps/api/src/canonical-host.ts). VITE_SITE_URL (the SITE_URL variable of
 * the deployment) overrides it: leave that variable empty or set to the same address.
 */
export const DEFAULT_SITE_URL = "https://wayofark.com";

/** The configured address without a trailing slash; the default one when nothing is configured. */
export function normalizeSiteUrl(configured?: string | null): string {
  return (configured?.trim() || DEFAULT_SITE_URL).replace(/\/+$/, "");
}
