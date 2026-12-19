import { buildCatalog } from "@ark-breeding/core";
import { PageTitle } from "~/components/layout/page";
import { SpeciesActions } from "~/components/species/actions";
import { MySpeciesLine } from "~/components/species/my-line";
import { BaseStats, BreedingPanel, SpeciesFigure, SpeciesNeighbours } from "~/components/species/sections";
import { useSpeciesPlayer } from "~/components/species/use-species-player";
import { publicMeta } from "~/lib/meta";
import { SITE_URL } from "~/lib/site";
import { formatDuration, speciesPageData } from "~/lib/species-page";
import type { Route } from "./+types/species-detail";

// EF-18: built at compile time for every species (pre-rendered page, ENF-05). The page is the
// visitor's; a signed-in player's creatures and server settings come in the browser (choice 8 B).
export async function loader({ params }: Route.LoaderArgs) {
  const { ASA_SPECIES } = await import("@ark-breeding/core/species-data");
  const catalog = buildCatalog(ASA_SPECIES);
  const i = catalog.findIndex((e) => e.slug === params.slug);
  if (i < 0) throw new Response("Espèce inconnue", { status: 404 });
  // neighbours: links between the pages, for the crawlers, with their drawing (choice 7 B)
  const near = (j: number) => {
    const e = catalog[j];
    return e ? { label: e.label, slug: e.slug, name: e.raw.name } : null;
  };
  const entry = catalog[i]!;
  return {
    species: speciesPageData(entry),
    // only the breeding values, so the browser applies the tribe's multipliers without the species file
    breedingValues: { breeding: entry.raw.breeding },
    previous: near(i - 1),
    next: near(i + 1),
  };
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
  const { species, breedingValues, previous, next } = loaderData;
  const player = useSpeciesPlayer(species.id);
  return (
    <article className="space-y-6">
      {/* choice 1 A: the drawing on half the width, the name and the actions beside it; the
          drawing is square, so the player's blocks arriving in the browser stay within its height */}
      <div className="grid grid-cols-1 items-start gap-6 sm:grid-cols-2">
        <SpeciesFigure species={species} />
        <div className="min-w-0 space-y-5">
          <div>
            <PageTitle>{species.label}</PageTitle>
            <p className="mt-1.5 text-muted-foreground [overflow-wrap:anywhere]">
              Stats et élevage dans ARK Survival Ascended
              {species.origin && ` · ${species.origin}`}
              {species.flyer && " · Volant"}
              {species.noGender && " · Sans sexe"}
            </p>
          </div>
          <SpeciesActions speciesId={species.id} label={species.label} breeds={!!species.breeding} player={player} />
          {player && <MySpeciesLine speciesId={species.id} label={species.label} noGender={species.noGender} player={player} />}
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <BreedingPanel values={breedingValues} eggTemperature={species.breeding?.eggTemperature ?? null} player={player} />
        <BaseStats stats={species.stats} />
      </div>

      <SpeciesNeighbours previous={previous} next={next} />
    </article>
  );
}
