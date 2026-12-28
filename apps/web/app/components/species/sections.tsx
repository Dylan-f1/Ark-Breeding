import { OFFICIAL_SERVER_MULTIPLIERS, breedingTimes, type RawSpecies, type SpeciesPicture } from "@ark-breeding/core";
import { PawPrint } from "lucide-react";
import { Link } from "react-router";
import { Panel } from "~/components/layout/page";
import { TamingCreature } from "~/components/taming/creature";
import { PANEL_CUT } from "~/components/taming/panel";
import { formatDuration, formatStat, type SpeciesPageData } from "~/lib/species-page";
import { cn } from "~/lib/utils";
import type { SpeciesPlayer } from "./use-species-player";

// EF-18: the parts of a species page, as Dylan chose them on 19/12/2026 (docs/DESIGN.md, « Fiche espèce »).

/**
 * Choice 1 A and 5 C: the drawing on half the width, the colour regions as its caption. A species
 * with no coloured render but a dossier picture (D-47, D-48: Vitryon) keeps that picture.
 */
export function SpeciesFigure({ species, image = null }: { species: SpeciesPageData; image?: SpeciesPicture | null }) {
  if (image) return <PendingFigure name={species.name} image={image} />;
  return (
    <figure className="min-w-0 space-y-2">
      <TamingCreature name={species.name} className="mx-auto w-full max-w-lg" />
      <figcaption className="text-sm text-muted-foreground">
        {species.colorRegions.length ? (
          <>
            <span className="text-foreground">Régions de couleur :</span>{" "}
            {species.colorRegions.map((r, i) => (
              <span key={r.index}>
                {i > 0 && " · "}
                <span className="tabular-nums">{r.index}</span> {r.name}
              </span>
            ))}
          </>
        ) : (
          "Pas de région de couleur."
        )}
      </figcaption>
    </figure>
  );
}

/**
 * D-46: a creature out in the game with no stat or breeding value on the site yet; the notice takes
 * the place of the Breeding panel and of the base stats, with no value made up. D-48: its picture is
 * the dossier drawing of ARK, shown as it is (no colour regions, no mask, no tint), the stone
 * background being part of it. With no picture, the figure is the neutral paw of the lists.
 */
export function PendingFigure({ name, image }: { name: string; image: SpeciesPicture | null }) {
  if (image) {
    return (
      <figure className="min-w-0 space-y-2">
        <img
          src={`/creatures/${encodeURIComponent(image.file)}`}
          width={image.width}
          height={image.height}
          alt={`Dessin du dossier de ${name} dans ARK`}
          decoding="async"
          className={cn("mx-auto h-auto w-full max-w-lg border", PANEL_CUT)}
        />
        <figcaption className="text-sm text-muted-foreground">Dessin du dossier de la créature dans ARK, © Studio Wildcard.</figcaption>
      </figure>
    );
  }
  return (
    <figure className="min-w-0 space-y-2">
      {/* the same grey paw as the tiles of the list, drawn in the pre-rendered page itself */}
      <div
        aria-hidden="true"
        className="mx-auto grid aspect-square w-full max-w-lg place-items-center bg-muted text-muted-foreground [clip-path:polygon(0_0,calc(100%-10px)_0,100%_10px,100%_100%,10px_100%,0_calc(100%-10px))]"
      >
        <PawPrint className="size-1/3" />
      </div>
      <figcaption className="text-sm text-muted-foreground">Pas encore de dessin pour cette créature.</figcaption>
    </figure>
  );
}

export function PendingNotice({ label, breedingUnknown = false }: { label: string; breedingUnknown?: boolean }) {
  // a boss: whether it breeds is not known, so no breeding and no update is promised
  if (breedingUnknown) {
    return (
      <Panel title="Pas de stats pour l'instant">
        <p className="max-w-prose text-sm">
          Les stats du {label} ne sont pas sur le site. On ne sait pas encore s'il se reproduit. La façon d'en obtenir un
          apprivoisé est sur la page Apprivoiser.
        </p>
      </Panel>
    );
  }
  return (
    <Panel title="Stats et élevage pas encore publiés">
      <p className="max-w-prose text-sm">
        Les stats de base et les temps d'élevage du {label} ne sont pas encore disponibles sur le site. Ils arriveront avec une
        prochaine mise à jour des données ; les étapes pour l'apprivoiser sont déjà sur la page Apprivoiser.
      </p>
    </Panel>
  );
}

const BREEDING_KEYS = ["eggHatchSpeedMultiplier", "babyMatureSpeedMultiplier", "matingIntervalMultiplier", "babyCuddleIntervalMultiplier"] as const;

/**
 * Choice 4 A: the same lines as before, with the durations of the tribe's server once the player is
 * known (breedingTimes, as the timers, D-25); the official ones in the pre-rendered page.
 */
export function BreedingPanel(props: {
  values: Pick<RawSpecies, "breeding">;
  eggTemperature: [number, number] | null;
  player: SpeciesPlayer | null;
  /** D-47: the species breeds, its times are not measured yet. */
  timesUnknown?: boolean;
  /** Dragontopia dragons only breed with the "Dragon Mating" skill. */
  dragonMating?: boolean;
}) {
  const { values, eggTemperature, player, timesUnknown = false, dragonMating = false } = props;
  const multipliers = player?.tribe.settings.multipliers ?? OFFICIAL_SERVER_MULTIPLIERS;
  const times = breedingTimes(values, multipliers);
  const tribe = player?.tribe;
  const source = tribe ? `Réglages de la tribu « ${tribe.name} »${tribe.server ? ` (serveur ${tribe.server.name})` : ""}` : "Valeurs officielles";
  const official = BREEDING_KEYS.every((k) => multipliers[k] === OFFICIAL_SERVER_MULTIPLIERS[k]);
  return (
    <Panel title="Élevage" description={tribe && official ? `${source} : multiplicateurs d'élevage officiels (x1)` : source}>
      {dragonMating && <p className="mb-3 border-l-2 border-mut pl-3 text-sm">Pour les accoupler, il te faut la compétence « Dragon Mating ».</p>}
      {times ? (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm tabular-nums">
          <dt className="text-muted-foreground">{times.birth.kind === "incubation" ? "Incubation" : "Gestation"}</dt>
          <dd>{formatDuration(times.birth.seconds)}</dd>
          <dt className="text-muted-foreground">Maturation</dt>
          <dd>{formatDuration(times.maturation)}</dd>
          <dt className="text-muted-foreground">Entre deux accouplements</dt>
          <dd>
            {formatDuration(times.matingCooldown[0])} à {formatDuration(times.matingCooldown[1])}
          </dd>
          {eggTemperature && (
            <>
              <dt className="text-muted-foreground">Température de l'œuf</dt>
              <dd>
                {eggTemperature[0]} à {eggTemperature[1]} °C
              </dd>
            </>
          )}
        </dl>
      ) : timesUnknown ? (
        <p className="max-w-prose text-sm text-muted-foreground">
          Cette créature se reproduit, mais ses temps d'incubation, de maturation et d'accouplement n'ont pas encore été relevés en
          jeu. Ils arriveront avec une prochaine mise à jour ; d'ici là, pas de minuteur pour elle.
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">Cette créature ne se reproduit pas.</p>
      )}
    </Panel>
  );
}

/**
 * Choice 6 C: the base stats folded in a panel band (native <details>, keyboard and screen readers
 * included); the table stays in the pre-rendered HTML for the search engines.
 */
export function BaseStats({ stats }: { stats: SpeciesPageData["stats"] }) {
  return (
    <details className={cn("group min-w-0 bg-card", PANEL_CUT)}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 border-b-2 border-primary bg-panel-2 px-4 py-2.5 hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
        <h2 className="mr-auto text-2xl leading-tight font-semibold [font-stretch:65%]">Stats de base et gain par niveau</h2>
        <span className="text-sm text-muted-foreground">
          <span className="group-open:hidden">Afficher</span>
          <span className="hidden group-open:inline">Masquer</span>
        </span>
        <span aria-hidden className="text-primary group-open:rotate-90">
          ›
        </span>
      </summary>
      <div className="px-4 py-3">
        <table className="w-full text-sm tabular-nums">
          <caption className="sr-only">Stats de base aux taux officiels</caption>
          <thead className="text-left text-xs text-muted-foreground">
            <tr className="border-b">
              <th scope="col" className="py-1 font-normal">
                Stat
              </th>
              <th scope="col" className="py-1 text-right font-normal">
                Base
              </th>
              <th scope="col" className="py-1 text-right font-normal">
                <abbr title="par niveau sauvage" className="no-underline">
                  + Sauv.
                </abbr>
              </th>
              <th scope="col" className="py-1 text-right font-normal">
                <abbr title="par niveau domestique, à 100 % d'efficacité" className="no-underline">
                  + Dom.
                </abbr>
              </th>
            </tr>
          </thead>
          <tbody>
            {stats.map((s) => (
              <tr key={s.stat} className="border-b border-border/50">
                <th scope="row" className="py-1.5 text-left font-normal">
                  {s.name}
                </th>
                <td className="py-1.5 text-right">{formatStat(s.base, s.percent)}</td>
                <td className="py-1.5 text-right">{s.perWildLevel > 0 ? formatStat(s.perWildLevel, s.percent) : "fixe"}</td>
                <td className="py-1.5 text-right">{s.perDomLevel > 0 ? formatStat(s.perDomLevel, s.percent) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-muted-foreground">
          Aux taux officiels. + Sauv. : par niveau sauvage ; + Dom. : par niveau domestique, créature apprivoisée à 100 % d'efficacité.
        </p>
      </div>
    </details>
  );
}

export interface Neighbour {
  label: string;
  slug: string;
  /** Name in the game data, which keys the drawing. */
  name: string;
}

/** Choice 7 B: the neighbours at the bottom with their drawing, and the whole list between them. */
export function SpeciesNeighbours({ previous, next }: { previous: Neighbour | null; next: Neighbour | null }) {
  const side = (e: Neighbour | null, dir: "previous" | "next") =>
    e ? (
      <Link
        to={`/especes/${e.slug}`}
        className={cn(
          "flex min-h-11 min-w-0 items-center gap-2 py-1 hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
          dir === "next" && "flex-row-reverse text-right",
        )}
      >
        {/* the link already says the name */}
        <span aria-hidden className="w-12 shrink-0 sm:w-16">
          <TamingCreature name={e.name} className="w-full" />
        </span>
        <span className="min-w-0 [overflow-wrap:anywhere]">
          <span className="block text-xs text-muted-foreground">{dir === "previous" ? "← Précédente" : "Suivante →"}</span>
          {e.label}
        </span>
      </Link>
    ) : (
      <span />
    );
  return (
    <nav aria-label="Autres espèces" className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 border-t pt-3 text-sm">
      {side(previous, "previous")}
      <Link
        to="/especes"
        className="inline-flex min-h-11 items-center px-2 text-center underline underline-offset-2 hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        Toutes les espèces
      </Link>
      {side(next, "next")}
    </nav>
  );
}
