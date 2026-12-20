import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { buildPublicCatalog } from "@ark-breeding/core";
import { ASA_SPECIES } from "@ark-breeding/core/species-data";
import { TAMING_METHODS } from "@ark-breeding/core/taming-methods";
import type { Config } from "@react-router/dev/config";
import { buildRobots, buildSitemap, prerenderPaths, sitemapPaths } from "./app/lib/seo.ts";
import { normalizeSiteUrl } from "./app/lib/site-url.ts";

const SITE_URL = normalizeSiteUrl(process.env.VITE_SITE_URL);
// species pages (EF-18, with the creatures ASB has no values for yet, D-46), taming calculator
// (D-41), legal notice: lib/seo.ts
const publicPaths = prerenderPaths(buildPublicCatalog(ASA_SPECIES, TAMING_METHODS).map((e) => e.slug));

export default {
  // Static build served by the API Worker. The public species pages are pre-rendered (EF-18,
  // ENF-05): crawlers get their content without running JavaScript.
  ssr: false,
  prerender: publicPaths,
  // ENF-05: sitemap of the public pages, and where to find it (lib/seo.ts, tested)
  async buildEnd({ reactRouterConfig }) {
    const client = join(reactRouterConfig.buildDirectory, "client");
    await writeFile(join(client, "sitemap.xml"), buildSitemap(SITE_URL, sitemapPaths(publicPaths)));
    await writeFile(join(client, "robots.txt"), buildRobots(SITE_URL));
  },
} satisfies Config;
