import { existsSync, readFileSync } from "node:fs";
import { buildCatalog, buildPublicCatalog } from "@ark-breeding/core";
import { ASA_SPECIES } from "@ark-breeding/core/species-data";
import { TAMING_METHODS } from "@ark-breeding/core/taming-methods";
import { beforeAll, describe, expect, it } from "vitest";
import { PRIVATE_PATHS, buildRobots, buildSitemap, prerenderPaths, sitemapPaths } from "./seo.ts";
import { DEFAULT_SITE_URL, normalizeSiteUrl } from "./site-url.ts";

const SITE = "https://exemple.test";
// same list as react-router.config.ts
const prerendered = prerenderPaths(buildPublicCatalog(ASA_SPECIES, TAMING_METHODS).map((e) => e.slug));

describe("sitemap.xml (ENF-05)", () => {
  const xml = buildSitemap(SITE, sitemapPaths(prerendered));
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

  it("liste l'accueil, les mentions légales, les espèces et le calculateur", () => {
    expect(locs).toContain(`${SITE}/`);
    expect(locs).toContain(`${SITE}/mentions-legales`);
    expect(locs).toContain(`${SITE}/especes`);
    expect(locs).toContain(`${SITE}/apprivoiser`);
  });

  it("contient une adresse par fiche espèce du catalogue, sans doublon", () => {
    const species = buildCatalog(ASA_SPECIES);
    expect(species.length).toBeGreaterThan(100);
    for (const e of species) expect(locs).toContain(`${SITE}/especes/${e.slug}`);
    expect(new Set(locs).size).toBe(locs.length);
  });

  it("contient aussi une adresse par créature de Dragontopia sans données (D-46)", () => {
    const slugs = ["khoron", "nanuqo", "pyraxus", "qilin", "silvanor", "xeranox", "zuffin"];
    for (const slug of slugs) expect(locs).toContain(`${SITE}/especes/${slug}`);
    // and none of them is in the catalog of the library
    const catalog = new Set(buildCatalog(ASA_SPECIES).map((e) => e.slug));
    for (const slug of slugs) expect(catalog.has(slug)).toBe(false);
  });

  it("garde l'adresse du Vitryon, passé au catalogue avec nos valeurs (D-47), une seule fois", () => {
    expect(locs.filter((l) => l === `${SITE}/especes/vitryon`)).toHaveLength(1);
    expect(buildCatalog(ASA_SPECIES).some((e) => e.slug === "vitryon")).toBe(true);
  });

  it("ne liste aucune page privée", () => {
    for (const loc of locs) for (const p of PRIVATE_PATHS) expect(loc!.startsWith(`${SITE}${p}`)).toBe(false);
  });
});

describe("robots.txt", () => {
  const robots = buildRobots(SITE);

  it("interdit chaque zone privée et annonce le sitemap", () => {
    for (const p of PRIVATE_PATHS) expect(robots).toContain(`Disallow: ${p}\n`);
    expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  });

  it("ne bloque ni l'accueil, ni les espèces, ni le calculateur", () => {
    const disallowed = [...robots.matchAll(/^Disallow: (.+)$/gm)].map((m) => m[1]!);
    for (const path of ["/", "/mentions-legales", "/especes", "/especes/rex", "/apprivoiser"])
      expect(disallowed.some((d) => path.startsWith(d))).toBe(false);
  });
});

describe("routes de l'application", () => {
  // every route of routes.ts is either public (in the sitemap) or covered by a Disallow line
  const source = readFileSync(new URL("../routes.ts", import.meta.url), "utf8");
  const paths = [...(source.match(/\bindex\(/g) ?? []).map(() => ""), ...[...source.matchAll(/\broute\(\s*"([^"]*)"/g)].map((m) => m[1]!)];
  const PUBLIC = new Set(["", "mentions-legales", "especes", "especes/:slug", "apprivoiser"]);

  it("a trouvé les routes", () => {
    expect(paths.length).toBeGreaterThanOrEqual(14);
  });

  it("toute route non publique est interdite dans robots.txt", () => {
    for (const path of paths.filter((p) => !PUBLIC.has(p))) {
      const url = `/${path.replace(/:.*$/, "")}`;
      expect(PRIVATE_PATHS.some((d) => url.startsWith(d)), `${url} devrait être dans PRIVATE_PATHS`).toBe(true);
    }
  });
});

// Pages produced by `npm run build`: checked only when a build is present
const built = new URL("../../build/client/", import.meta.url);
const page = (path: string) => readFileSync(new URL(`${path.replace(/^\//, "")}/index.html`, built), "utf8");
const tag = (html: string, re: RegExp) => re.exec(html)?.[1];

describe.skipIf(!existsSync(new URL("sitemap.xml", built)))("pages pré-rendues (build présent)", () => {
  // The address the build used, read from its own robots.txt (the variable may differ between the build and the test).
  // Read in beforeAll, not in the describe body: Vitest runs the body even when the suite is skipped, which would
  // throw ENOENT on a machine without a build (CI runs `npm test` before `npm run build`).
  let configured = "";
  beforeAll(() => {
    configured = readFileSync(new URL("robots.txt", built), "utf8").match(/^Sitemap: (.+)\/sitemap\.xml$/m)![1]!;
  });

  it("chaque page a un titre, une description, une adresse canonique et un Open Graph", () => {
    for (const path of prerendered) {
      const html = page(path);
      expect(tag(html, /<title>([^<]+)<\/title>/), `${path} : titre`).toBeTruthy();
      expect(tag(html, /<meta name="description" content="([^"]+)"/), `${path} : description`).toBeTruthy();
      expect(tag(html, /<link rel="canonical" href="([^"]+)"/), `${path} : canonique`).toBe(`${configured}${path}`);
      expect(tag(html, /<meta property="og:url" content="([^"]+)"/), `${path} : og:url`).toBe(`${configured}${path}`);
      expect(tag(html, /<meta property="og:title" content="([^"]+)"/), `${path} : og:title`).toBeTruthy();
    }
  });

  it("les titres sont uniques d'une page à l'autre", () => {
    const titles = prerendered.map((path) => tag(page(path), /<title>([^<]+)<\/title>/));
    expect(new Set(titles).size).toBe(titles.length);
  });

  it("la fiche d'une créature sans données annonce « pas encore publiés » et ne promet aucune stat (D-46)", () => {
    const html = page("/especes/khoron");
    expect(html).toContain("pas encore publiés");
    expect(html).toContain("Dragontopia");
    expect(html).toContain('/apprivoiser?espece=');
    expect(html).not.toContain("Stats de base et gain par niveau");
    expect(html).not.toContain("Plan d&#x27;élevage");
    expect(tag(html, /<title>([^<]+)<\/title>/)).not.toMatch(/stats, incubation/);
  });

  it("la fiche d'une créature de Dragontopia affiche le dessin de son dossier, tel quel (D-48)", () => {
    const html = page("/especes/qilin");
    const img = html.match(/<img[^>]*Qilin_ASA\.webp[^>]*>/)?.[0] ?? "";
    expect(img).toContain('src="/creatures/Qilin_ASA.webp"');
    expect(img).toContain('width="640"');
    expect(img).toContain('height="479"');
    expect(img).toContain('alt="Dessin du dossier de Qilin dans ARK"');
    expect(img).not.toContain("<canvas");
    expect(html).not.toContain("Pas encore de dessin");
  });

  it("la liste des espèces ne laisse plus croire que ces créatures ne sont pas sorties (D-48)", () => {
    const html = page("/especes");
    expect(html).not.toMatch(/Dragontopia(<!-- -->)? · à venir/);
    expect(html).toContain("stats à venir");
    expect(html).toMatch(/<img[^>]*Zuffin_ASA\.webp[^>]*loading="lazy"/);
  });

  it("une fiche espèce porte son fil d'Ariane en données structurées", () => {
    expect(page("/especes/rex")).toContain('"@type":"BreadcrumbList"');
  });

  it("le sitemap construit liste chaque page pré-rendue", () => {
    const sitemap = readFileSync(new URL("sitemap.xml", built), "utf8");
    for (const path of sitemapPaths(prerendered)) expect(sitemap, path).toContain(`<loc>${configured}${path}</loc>`);
  });
});

describe("adresse du site", () => {
  it("garde l'adresse actuelle par défaut et retire la barre finale", () => {
    expect(normalizeSiteUrl(undefined)).toBe(DEFAULT_SITE_URL);
    expect(normalizeSiteUrl("")).toBe(DEFAULT_SITE_URL);
    expect(normalizeSiteUrl("https://wayofark.com/")).toBe("https://wayofark.com");
  });
});
