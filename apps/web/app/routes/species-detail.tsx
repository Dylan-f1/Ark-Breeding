import { DRAGON_MATING_SPECIES, buildPublicCatalog } from "@ark-breeding/core";
import { PageTitle } from "~/components/layout/page";
import { SpeciesActions } from "~/components/species/actions";
import { MySpeciesLine } from "~/components/species/my-line";
import { BaseStats, BreedingPanel, PendingFigure, PendingNotice, SpeciesFigure, SpeciesNeighbours } from "~/components/species/sections";
import { useSpeciesPlayer } from "~/components/species/use-species-player";
import { publicMeta } from "~/lib/meta";
import { SITE_NAME, SITE_URL } from "~/lib/site";
import { formatDuration, speciesPageData } from "~/lib/species-page";
import type { Route } from "./+types/species-detail";

// EF-18: built at compile time for every species (pre-rendered page, ENF-05). The page is the
// visitor's; a signed-in player's creatures and server settings come in the browser (choice 8 B).
// D-46: the creatures ASB has no values for yet have a page too, with no stat (`kind: "pending"`).
export async function loader({ params }: Route.LoaderArgs) {
  const [{ ASA_SPECIES }, { TAMING_METHODS }] = await Promise.all([
    import("@ark-breeding/core/species-data"),
    import("@ark-breeding/core/taming-methods"),
  ]);
  const catalog = buildPublicCatalog(ASA_SPECIES, TAMING_METHODS);
  const i = catalog.findIndex((e) => e.slug === params.slug);
  if (i < 0) throw new Response("Espèce inconnue", { status: 404 });
  // neighbours: links between the pages, for the crawlers, with their drawing (choice 7 B)
  const near = (j: number) => {
    const e = catalog[j];
    return e ? { label: e.label, slug: e.slug, name: e.name } : null;
  };
  const entry = catalog[i]!;
  const around = { previous: near(i - 1), next: near(i + 1) };
  if (!entry.data) {
    const { id, label, name, slug, pending, image } = entry;
    const { dlc, released, breedingUnknown = false } = pending!;
    return { kind: "pending" as const, species: { id, label, name, slug, dlc, released, breedingUnknown, image }, ...around };
  }
  return {
    kind: "full" as const,
    species: speciesPageData(entry.data),
    // D-47, D-48: our own species with no coloured render keep their dossier picture
    image: entry.image,
    // only the breeding values, so the browser applies the tribe's multipliers without the species file
    breedingValues: { breeding: entry.data.raw.breeding },
    ...around,
  };
}

export function meta({ data }: Route.MetaArgs) {
  if (!data) return [{ title: `Espèce introuvable — ${SITE_NAME}` }];
  const { label, slug } = data.species;
  let title: string;
  let description: string;
  if (data.kind === "pending") {
    // D-46: no stat to promise; what the page does hold is the taming link and the DLC
    title = `${label} (${data.species.dlc}) : apprivoisement dans ARK Survival Ascended — ${SITE_NAME}`;
    description = data.species.breedingUnknown
      ? `Le ${label}, boss de l'extension ${data.species.dlc} d'ARK Survival Ascended : comment en obtenir un apprivoisé. On ne sait pas encore s'il se reproduit.`
      : `Le ${label}, créature de l'extension ${data.species.dlc} d'ARK Survival Ascended : étapes pour l'apprivoiser. Stats et élevage pas encore publiés.`;
  } else {
    const { breeding } = data.species;
    const times = breeding
      ? ` ${breeding.birth.kind === "egg" ? "Incubation" : "Gestation"} : ${formatDuration(breeding.birth.seconds)}, maturation : ${formatDuration(breeding.maturation)}.`
      : data.species.breedingTimesUnknown
        ? " Temps d'élevage pas encore relevés."
        : "";
    // D-47: no incubation or maturation to promise when they are not measured yet
    title = data.species.breedingTimesUnknown
      ? `${label} : stats et élevage (ARK Survival Ascended) — ${SITE_NAME}`
      : `${label} : stats, incubation et maturation (ARK Survival Ascended) — ${SITE_NAME}`;
    description = `Stats de base et gain par niveau du ${label} dans ARK Survival Ascended.${times} Suis tes lignées, mutations et meilleurs couples avec ${SITE_NAME}.`;
  }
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
  // two components: the player's hook runs only for a species that has data
  return loaderData.kind === "pending" ? <PendingSpecies data={loaderData} /> : <FullSpecies data={loaderData} />;
}

// D-46: out in the game, not yet in the data: name, DLC, taming link, a notice in place of the
// breeding and stat panels. Nothing of the player's applies (no library, plan, timers, adding).
function PendingSpecies({ data }: { data: Extract<Route.ComponentProps["loaderData"], { kind: "pending" }> }) {
  const { species, previous, next } = data;
  return (
    <article className="space-y-6">
      <div className="grid grid-cols-1 items-start gap-6 sm:grid-cols-2">
        <PendingFigure name={species.name} image={species.image} />
        <div className="min-w-0 space-y-5">
          <div>
            <PageTitle>{species.label}</PageTitle>
            <p className="mt-1.5 text-muted-foreground [overflow-wrap:anywhere]">
              Extension {species.dlc} (sortie le {species.released.split("-").reverse().join("/")})
            </p>
          </div>
          <SpeciesActions speciesId={species.id} label={species.label} breeds={false} player={null} tamingOnly />
        </div>
      </div>
      <PendingNotice label={species.label} breedingUnknown={species.breedingUnknown} />
      <SpeciesNeighbours previous={previous} next={next} />
    </article>
  );
}

function FullSpecies({ data }: { data: Extract<Route.ComponentProps["loaderData"], { kind: "full" }> }) {
  const { species, image, breedingValues, previous, next } = data;
  const player = useSpeciesPlayer(species.id);
  const breeds = !!species.breeding || species.breedingTimesUnknown;
  return (
    <article className="space-y-6">
      {/* choice 1 A: the drawing on half the width, the name and the actions beside it; the
          drawing is square, so the player's blocks arriving in the browser stay within its height */}
      <div className="grid grid-cols-1 items-start gap-6 sm:grid-cols-2">
        <SpeciesFigure species={species} image={image} />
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
          <SpeciesActions speciesId={species.id} label={species.label} breeds={breeds} timers={!!species.breeding} player={player} />
          {player && <MySpeciesLine speciesId={species.id} label={species.label} noGender={species.noGender} player={player} />}
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <BreedingPanel
          values={breedingValues}
          eggTemperature={species.breeding?.eggTemperature ?? null}
          player={player}
          timesUnknown={species.breedingTimesUnknown}
          dragonMating={DRAGON_MATING_SPECIES.has(species.id)}
        />
        <BaseStats stats={species.stats} />
      </div>

      <SpeciesNeighbours previous={previous} next={next} />
    </article>
  );
}
