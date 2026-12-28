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

  it("garde l'adresse des 8 créatures de Dragontopia, passées au catalogue avec nos valeurs (D-47, D-50), une seule fois", () => {
    const catalog = new Set(buildCatalog(ASA_SPECIES).map((e) => e.slug));
    for (const slug of ["khoron", "nanuqo", "pyraxus", "qilin", "silvanor", "vitryon", "xeranox", "zuffin"]) {
      expect(locs.filter((l) => l === `${SITE}/especes/${slug}`), slug).toHaveLength(1);
      expect(catalog.has(slug), slug).toBe(true);
    }
    // same number of species pages as before D-50 (the 7 were "stats à venir" pages), plus the boss
    expect(locs.filter((l) => l!.startsWith(`${SITE}/especes/`))).toHaveLength(catalog.size + 1);
    expect(catalog.size).toBe(187);
    expect(locs).toContain(`${SITE}/especes/drathorak`);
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

  it("la fiche du Khoron a ses stats (wiki, D-50) et ses temps d'élevage (ENF-08)", () => {
    // React separates the adjacent texts of the pre-rendered page with empty comments
    const html = page("/especes/khoron").replace(/<!-- -->/g, "");
    expect(html).not.toContain("pas encore publiés");
    expect(html).not.toContain("pas encore été relevés");
    expect(html).toContain("Stats de base et gain par niveau");
    expect(html).toMatch(/>Incubation<\/dt><dd>5 h<\/dd>/);
    expect(html).toMatch(/>Maturation<\/dt><dd>3 j 20 h 36 min<\/dd>/);
    expect(html).toMatch(/>Température de l&#x27;œuf<\/dt><dd>50 à 60 °C<\/dd>|>Température de l'œuf<\/dt><dd>50 à 60 °C<\/dd>/);
    expect(html).toContain('/apprivoiser?espece=');
    expect(tag(html, /<title>([^<]+)<\/title>/)).toMatch(/Khoron : stats, incubation et maturation/);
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

  it("la fiche du Drathorak ne promet ni stats à venir ni élevage (EF-29)", () => {
    const html = page("/especes/drathorak").replace(/<!-- -->/g, "");
    expect(html).toMatch(/On ne sait pas encore s(&#x27;|')il se reproduit/);
    expect(html).not.toContain("pas encore publiés");
    expect(html).not.toContain("pas encore publiées");
    expect(html).not.toContain("prochaine mise à jour");
    expect(html).not.toContain("Stats de base et gain par niveau");
    expect(html).not.toContain("Dragon Mating");
    expect(html).toContain("/apprivoiser?espece=TitanDragon_Character_BP");
  });

  it("la phrase « Dragon Mating » est sur la fiche des dragons de Dragontopia, pas ailleurs", () => {
    for (const slug of ["khoron", "umbra", "zuffin"]) expect(page(`/especes/${slug}`), slug).toContain("Dragon Mating");
    expect(page("/especes/rex")).not.toContain("Dragon Mating");
  });

  it("la liste des espèces n'annonce plus de « stats à venir » (D-50) et garde les dessins des dossiers (D-48)", () => {
    const html = page("/especes");
    expect(html).not.toMatch(/Dragontopia(<!-- -->)? · à venir/);
    expect(html).not.toContain("stats à venir");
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
