/**
 * The one place that knows the public address of the site (ENF-05: canonical links, Open Graph,
 * sitemap, robots.txt). Plain TypeScript with no `import.meta`, so that react-router.config.ts
 * (Node, at build time) and the app (Vite) read the same value.
 *
 * The domain is changing to https://wayofark.com: when it goes live, change DEFAULT_SITE_URL here
 * (or set VITE_SITE_URL / the SITE_URL variable of the deployment), nowhere else.
 */
export const DEFAULT_SITE_URL = "https://ark-breeding.df-dev.workers.dev";

/** The configured address without a trailing slash; the default one when nothing is configured. */
export function normalizeSiteUrl(configured?: string | null): string {
  return (configured?.trim() || DEFAULT_SITE_URL).replace(/\/+$/, "");
}
