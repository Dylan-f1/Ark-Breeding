import { SITE_NAME, SITE_URL } from "./site.ts";

type MetaDescriptor = Record<string, unknown>;

/**
 * Title, description, canonical address and Open Graph / Twitter card of a public page (ENF-05,
 * O-02). No image: the site has none yet (to supply, see docs/AUDIT-QUALITE.md).
 */
export function publicMeta(page: {
  title: string;
  description: string;
  /** Path of the page, from the root ("/especes/rex"). */
  path: string;
  type?: "website" | "article";
  /** Structured data (JSON-LD) of the page. */
  structuredData?: Record<string, unknown>;
}): MetaDescriptor[] {
  const url = `${SITE_URL}${page.path}`;
  return [
    { title: page.title },
    { name: "description", content: page.description },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:locale", content: "fr_FR" },
    { property: "og:type", content: page.type ?? "website" },
    { property: "og:title", content: page.title },
    { property: "og:description", content: page.description },
    { property: "og:url", content: url },
    { name: "twitter:card", content: "summary" },
    { name: "twitter:title", content: page.title },
    { name: "twitter:description", content: page.description },
    ...(page.structuredData ? [{ "script:ld+json": page.structuredData }] : []),
  ];
}

/** A page of the player's own space: a title, and a request not to index it (robots.txt already keeps crawlers out). */
export function privateMeta(title: string): MetaDescriptor[] {
  return [{ title }, { name: "robots", content: "noindex" }];
}

/** JSON-LD of the whole site, for the home page. */
export const WEBSITE_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  inLanguage: "fr",
  description: "Extracteur de stats, bibliothèque partagée par tribu et plan d'élevage pour ARK Survival Ascended.",
};
