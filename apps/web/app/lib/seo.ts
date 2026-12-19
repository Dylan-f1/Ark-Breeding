// ENF-05, O-02: what crawlers are told about the site. Plain functions with no dependency, shared
// by react-router.config.ts (build) and the tests.

/** Pages that exist but are not for search engines: the player's own data and the account. */
export const PRIVATE_PATHS = [
  "/api/",
  "/bibliotheque",
  "/creature/",
  "/lignee/",
  "/minuteurs",
  "/tribu",
  "/compte",
  "/connexion",
  "/rejoindre/",
] as const;

/**
 * Pages pre-rendered at build time: the species list and sheets (EF-18), the taming calculator
 * (D-41) and the legal notice. The legal notice sits under the signed-in layout (clientLoader),
 * so its pre-rendered HTML holds the head (title, description, canonical, Open Graph) and the
 * loading panels, not its text: the app fills the body in the browser.
 */
export function prerenderPaths(speciesSlugs: readonly string[]): string[] {
  return ["/especes", ...speciesSlugs.map((slug) => `/especes/${slug}`), "/apprivoiser", "/mentions-legales"];
}

/**
 * The home page is public but cannot be pre-rendered: pre-rendering "/" turns index.html into the
 * home page, and the Worker serves index.html for every unknown address (SPA fallback), so all
 * the private URLs would start with the home page's canonical link. Crawlers that run JavaScript
 * read it as it is.
 */
export const PUBLIC_UNRENDERED_PATHS = ["/"] as const;

/** Every address the sitemap lists: the pre-rendered public pages plus the other public ones. */
export function sitemapPaths(prerendered: readonly string[]): string[] {
  return [...new Set([...PUBLIC_UNRENDERED_PATHS, ...prerendered])];
}

const escapeXml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function buildSitemap(siteUrl: string, paths: readonly string[]): string {
  const urls = paths.map((path) => `  <url><loc>${escapeXml(siteUrl + path)}</loc></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function buildRobots(siteUrl: string): string {
  const disallow = PRIVATE_PATHS.map((p) => `Disallow: ${p}`).join("\n");
  return `User-agent: *\n${disallow}\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
}
