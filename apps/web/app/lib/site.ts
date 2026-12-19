import { normalizeSiteUrl } from "./site-url.ts";

/** Public address of the site: canonical links, Open Graph, sitemap (ENF-05). Set VITE_SITE_URL with the domain name (default and details in site-url.ts). */
export const SITE_URL = normalizeSiteUrl(import.meta.env.VITE_SITE_URL);

/** Name of the site, as written in titles and in the structured data. */
export const SITE_NAME = "Ark-breeding";
