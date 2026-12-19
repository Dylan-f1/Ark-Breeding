import { buildCatalog } from "@ark-breeding/core";
import { Link } from "react-router";
import { Button } from "~/components/ui/button";
import { Gauge, PageHeader, Panel } from "~/components/layout/page";
import { TamingCreature } from "~/components/taming/creature";
import { publicMeta } from "~/lib/meta";
import { SITE_URL } from "~/lib/site";
import { formatDuration, formatStat, speciesPageData } from "~/lib/species-page";
import type { Route } from "./+types/species-detail";

// EF-18: built at compile time for every species (pre-rendered page, ENF-05)
export async function loader({ params }: Route.LoaderArgs) {
  const { ASA_SPECIES } = await import("@ark-breeding/core/species-data");
  const catalog = buildCatalog(ASA_SPECIES);
  const i = catalog.findIndex((e) => e.slug === params.slug);
  if (i < 0) throw new Response("Espèce inconnue", { status: 404 });
  // neighbours: links between the pages, for the crawlers
  const near = (j: number) => {
    const e = catalog[j];
    return e ? { label: e.label, slug: e.slug } : null;
  };
  return { species: speciesPageData(catalog[i]!), previous: near(i - 1), next: near(i + 1) };
}

export function meta({ data }: Route.MetaArgs) {
  if (!data) return [{ title: "Espèce introuvable — Ark-breeding" }];
  const { label, slug, breeding } = data.species;
  const times = breeding
    ? ` ${breeding.birth.kind === "egg" ? "Incubation" : "Gestation"} : ${formatDuration(breeding.birth.seconds)}, maturation : ${formatDuration(breeding.maturation)}.`
    : "";
  const title = `${label} : stats, incubation et maturation (ARK Survival Ascended) — Ark-breeding`;
  const description = `Stats de base et gain par niveau du ${label} dans ARK Survival Ascended.${times} Suis tes lignées, mutations et meilleurs couples avec Ark-breeding.`;
  return publicMeta({
    title,
    description,
    path: `/especes/${slug}`,
    type: "article",
    // the way down the site, for the search engine (Accueil > Espèces > this species)
    structuredData: {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Accueil", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Espèces", item: `${SITE_URL}/especes` },
        { "@type": "ListItem", position: 3, name: label, item: `${SITE_URL}/especes/${slug}` },
      ],
    },
  });
}

export default function SpeciesDetail({ loaderData }: Route.ComponentProps) {
  const { species, previous, next } = loaderData;
  const { breeding } = species;
  const maxWild = Math.max(0, ...species.stats.filter((s) => !s.percent).map((s) => s.perWildLevel));
  return (
    <article className="space-y-6">
      {/* D-35, point 28: the drawing of the species on the right, as on the taming calculator */}
      <div className="grid max-w-3xl grid-cols-[minmax(0,1fr)_6rem] items-center gap-4 sm:grid-cols-[minmax(0,1fr)_9rem]">
        <div className="min-w-0 space-y-3">
          <PageHeader
            back={{ to: "/especes", label: "Toutes les espèces" }}
            title={species.label}
            subtitle={
              <>
                Stats et élevage dans ARK Survival Ascended
                {species.origin && ` · ${species.origin}`}
                {species.flyer && " · Volant"}
                {species.noGender && " · Sans sexe"}
              </>
            }
          />
          <Button asChild>
            <Link to={`/bibliotheque/ajouter?espece=${encodeURIComponent(species.id)}`}>Ajouter à mon élevage</Link>
          </Button>
        </div>
        <TamingCreature name={species.name} className="w-full" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <Panel title="Stats de base">
            {/* D-35, point 29: level bars, the wild gain compared between stats (percentages listed apart) */}
            <ul className="space-y-2">
              {species.stats
                .filter((s) => !s.percent)
                .map((s) => (
                  <li key={s.stat} className="space-y-0.5 text-sm">
                    <p className="flex flex-wrap justify-between gap-x-2">
                      <span>{s.name}</span>
                      <span className="tabular-nums">
                        {formatStat(s.base, s.percent)}{" "}
                        <span className="text-muted-foreground">
                          {s.perWildLevel > 0 ? `+${formatStat(s.perWildLevel, s.percent)} par niveau sauvage` : "fixe"}
                          {s.perDomLevel > 0 && `, +${formatStat(s.perDomLevel, s.percent)} domestique`}
                        </span>
                      </span>
                    </p>
                    <Gauge value={maxWild ? s.perWildLevel / maxWild : 0} />
                  </li>
                ))}
            </ul>
            {species.stats.some((s) => s.percent) && (
              <ul className="mt-3 space-y-0.5 border-t pt-2 text-sm">
                {species.stats
                  .filter((s) => s.percent)
                  .map((s) => (
                    <li key={s.stat} className="flex flex-wrap justify-between gap-x-2">
                      <span>{s.name}</span>
                      <span className="tabular-nums">
                        {formatStat(s.base, s.percent)}{" "}
                        <span className="text-muted-foreground">
                          {s.perWildLevel > 0 ? `+${formatStat(s.perWildLevel, s.percent)} par niveau sauvage` : "fixe"}
                          {s.perDomLevel > 0 && `, +${formatStat(s.perDomLevel, s.percent)} domestique`}
                        </span>
                      </span>
                    </li>
                  ))}
              </ul>
            )}
            <p className="mt-2 text-xs text-muted-foreground">
              Aux taux officiels. Niveau domestique : créature apprivoisée à 100 % d'efficacité.
            </p>
          </Panel>

        <div className="space-y-6">
          <Panel title="Élevage">
              {breeding ? (
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                  <dt className="text-muted-foreground">{breeding.birth.kind === "egg" ? "Incubation" : "Gestation"}</dt>
                  <dd>{formatDuration(breeding.birth.seconds)}</dd>
                  <dt className="text-muted-foreground">Maturation</dt>
                  <dd>{formatDuration(breeding.maturation)}</dd>
                  <dt className="text-muted-foreground">Entre deux accouplements</dt>
                  <dd>
                    {formatDuration(breeding.matingCooldown[0])} à {formatDuration(breeding.matingCooldown[1])}
                  </dd>
                  {breeding.eggTemperature && (
                    <>
                      <dt className="text-muted-foreground">Température de l'œuf</dt>
                      <dd>
                        {breeding.eggTemperature[0]} à {breeding.eggTemperature[1]} °C
                      </dd>
                    </>
                  )}
                </dl>
              ) : (
                <p className="text-sm text-muted-foreground">Cette créature ne se reproduit pas.</p>
              )}
              <p className="mt-3 text-xs text-muted-foreground">Aux taux officiels (x1).</p>
            </Panel>

          {species.colorRegions.length > 0 && (
            <Panel title="Régions de couleur">
                <ul className="space-y-1 text-sm">
                  {species.colorRegions.map((r) => (
                    <li key={r.index}>
                      <span className="text-muted-foreground">Région {r.index} :</span> {r.name}
                    </li>
                  ))}
                </ul>
              </Panel>
          )}
        </div>
      </div>

      <nav aria-label="Espèces voisines" className="flex justify-between gap-4 border-t pt-4 text-sm">
        {previous ? (
          <Link to={`/especes/${previous.slug}`} className="underline-offset-2 hover:underline">
            ← {previous.label}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link to={`/especes/${next.slug}`} className="underline-offset-2 hover:underline">
            {next.label} →
          </Link>
        )}
      </nav>
    </article>
  );
}
