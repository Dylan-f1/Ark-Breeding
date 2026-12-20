import {
  MUTATION_LIMIT,
  STAT_NAMES_FR,
  STAT_SHORT_NAMES_FR,
  STATS_COUNT,
  Stat,
  bestMark,
  breedingTimes,
  calculateStatValue,
  formatDuration,
  isPercentageStat,
  lineBests,
  planBreeding,
  type BreedingCandidate,
  type Creature,
  type PreparedSpecies,
} from "@ark-breeding/core";
import { ArrowLeft, Timer } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Link, redirect, useNavigate, useSearchParams, type ShouldRevalidateFunction } from "react-router";
import { toast } from "sonner";
import { breedableStats, lineSample, mutatedLevelsOf, nameOf, StarIcon, wildPoints } from "~/components/library/species-table";
import { Button } from "~/components/ui/button";
import { LoadingPanels } from "~/components/layout/page";
import { PANEL_CUT } from "~/components/taming/panel";
import { ApiError, createTimer, fetchLibrary } from "~/lib/api";
import { libraryMutations, type MutationInfo } from "~/lib/parents";
import { useSpeciesData } from "~/lib/species";
import { cn } from "~/lib/utils";
import { privateMeta } from "~/lib/meta";
import { SITE_NAME } from "~/lib/site";
import type { Route } from "./+types/lineage";

export function meta({}: Route.MetaArgs) {
  return privateMeta(`Plan d'élevage — ${SITE_NAME}`);
}

export async function clientLoader() {
  try {
    return await fetchLibrary();
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) throw redirect("/connexion");
    throw e;
  }
}

// the stat selection lives in the query string: no refetch when it changes
export const shouldRevalidate: ShouldRevalidateFunction = ({ currentUrl, nextUrl, defaultShouldRevalidate }) =>
  currentUrl.pathname === nextUrl.pathname && currentUrl.search !== nextUrl.search ? false : defaultShouldRevalidate;

const percent = (x: number, digits = 1) => `${(x * 100).toLocaleString("fr-FR", { maximumFractionDigits: digits })} %`;
/** EF-13 as a frequency (D-35, point 7): "1 sur 64" reads better than "1,6 %". */
const oneIn = (p: number) => (p > 0 ? `1 sur ${Math.round(1 / p).toLocaleString("fr-FR")}` : "aucun");

/** Value shown in game for a baby with these wild levels on a stat (no domestic level, no imprinting). */
function babyValue(species: PreparedSpecies, s: number, points: number) {
  const v = calculateStatValue(species, s, { wild: points, dom: 0 }, { tamed: true, tamingEffectiveness: 1, imprintingBonus: 0 });
  return isPercentageStat(s)
    ? `${(v * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`
    : v.toLocaleString("fr-FR", { maximumFractionDigits: 0 });
}

const TINT = { clean: "bg-clean/15 font-bold text-clean", mut: "bg-mut/15 font-semibold text-mut" } as const;

/** Head band of the plan's panels (D-35, cut corners, cyan filet). */
const Head = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn("border-b-2 border-primary bg-panel-2 px-3 py-2", className)}>{children}</div>
);

/** Points a creature brings to the plan on a stat; null when it does not count (mutated, D-29). */
type PointsOf = (c: Creature, s: number) => number | null;

function toCandidate(c: Creature, stats: number[], pointsOf: PointsOf, counters?: MutationInfo): BreedingCandidate {
  const points = Array<number>(12).fill(0);
  for (const s of stats) points[s] = pointsOf(c, s) ?? 0;
  return {
    id: c.id,
    name: c.name,
    sex: c.sex,
    points,
    mutationsMother: counters?.mother ?? c.mutationsMother,
    mutationsFather: counters?.father ?? c.mutationsFather,
  };
}

/**
 * Level of a baby of this pair: 1 + its wild levels (mutations included) on every stat but
 * torpidity, each one taken from the mother or the father. Unknown levels count as 0. Without
 * mutations (D-29), a mutated stat is left aside when the other parent has it clean; `mutatedOnly`
 * lists the stats both parents have mutated (no clean baby possible there).
 */
function babyLevels(mother: Creature, father: Creature, pointsOf: PointsOf) {
  let best = 1;
  let worst = 1;
  const mutatedOnly: number[] = [];
  for (let s = 0; s < STATS_COUNT; s++) {
    if (s === Stat.Torpidity) continue;
    const usable = [pointsOf(mother, s), pointsOf(father, s)].filter((p): p is number => p !== null);
    if (!usable.length) mutatedOnly.push(s);
    const values = usable.length ? usable : [wildPoints(mother, s), wildPoints(father, s)];
    best += Math.max(...values);
    worst += Math.min(...values);
  }
  return { best, worst, mutatedOnly };
}

/** EF-12 / EF-13: the 5 best pairs of a line. */
export default function Lineage({ loaderData, params }: Route.ComponentProps) {
  const { tribe, creatures } = loaderData;
  const speciesData = useSpeciesData();
  const [search, setSearch] = useSearchParams();
  const option = speciesData?.byId(params.speciesId);
  const species = speciesData?.prepared(params.speciesId, tribe.settings.multipliers);
  const allStats = species ? breedableStats(species) : [];
  const excluded = new Set((search.get("sans") ?? "").split(",").filter(Boolean).map(Number));
  const stats = allStats.filter((s) => !excluded.has(s));

  const line = creatures.filter((c) => c.speciesId === params.speciesId);
  const byId = new Map(line.map((c) => [c.id, c]));
  // fertile creatures can be bred (the dead or useless ones are deleted, D-30)
  const candidates = line.filter((c) => !c.neutered);

  // ASA export counters stay at 0: the ones rebuilt from the parents decide the 20-mutation limit
  const counters = useMemo(
    () => (speciesData ? libraryMutations(creatures, (id) => speciesData.prepared(id, tribe.settings.multipliers)) : undefined),
    [creatures, speciesData, tribe.settings.multipliers],
  );
  const total = (c: Creature) => (counters?.get(c.id)?.mother ?? c.mutationsMother) + (counters?.get(c.id)?.father ?? c.mutationsFather);

  // D-29: aim at the best creature without any mutation: mutated stats do not count
  const clean = search.get("propre") === "1";
  const pointsOf: PointsOf = (c, s) =>
    clean && mutatedLevelsOf(c, s, counters?.get(c.id)) > 0 ? null : wildPoints(c, s);

  // D-28: the same bests as the Library (whole line, unknown levels left aside); without mutations
  // (D-29) a mutated stat does not count
  const sampleOf = (c: Creature, s: number) => {
    const v = lineSample(counters)(c, s);
    return v && clean && v.mutated ? null : v;
  };
  const bests = lineBests(stats, line, sampleOf);

  const plan = useMemo(
    () =>
      planBreeding(
        candidates.map((c) => toCandidate(c, stats, pointsOf, counters?.get(c.id))),
        stats,
        { noGender: species?.raw.noGender },
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [creatures, stats.join(","), species, counters, clean],
  );

  // D-34: one click starts the timers of a pair, with the tribe's server rates: the female's
  // mating cooldown, the birth (incubation or gestation), then the maturation once born
  const navigate = useNavigate();
  const [mating, setMating] = useState<string | null>(null);
  async function mate(mother: Creature, father: Creature) {
    const times = species ? breedingTimes(species.raw, tribe.settings.multipliers) : null;
    if (!times) return;
    const key = `${mother.id}-${father.id}`;
    setMating(key);
    const now = Date.now();
    const born = now + times.birth.seconds * 1000;
    const pair = `${mother.name} × ${father.name}`;
    try {
      await createTimer({
        speciesId: params.speciesId, kind: "mating", name: `${mother.name} (accouplement)`,
        startsAt: new Date(now).toISOString(), durationSeconds: times.matingCooldown[1], cuddleInterval: null,
      });
      await createTimer({
        speciesId: params.speciesId, kind: "birth", name: pair,
        startsAt: new Date(now).toISOString(), durationSeconds: times.birth.seconds, cuddleInterval: null,
      });
      await createTimer({
        speciesId: params.speciesId, kind: "maturation", name: `Bébé ${pair}`,
        startsAt: new Date(born).toISOString(), durationSeconds: times.maturation, cuddleInterval: times.cuddleInterval,
      });
      toast.success(`Minuteurs lancés pour ${pair}.`, {
        description: `${times.birth.kind === "gestation" ? "Gestation" : "Incubation"} : ${formatDuration(times.birth.seconds)}, puis maturation : ${formatDuration(times.maturation)}.`,
        action: { label: "Voir", onClick: () => navigate("/minuteurs") },
        duration: 10_000,
      });
    } catch {
      toast.error("Les minuteurs n'ont pas pu être lancés.");
    } finally {
      setMating(null);
    }
  }

  function toggleClean() {
    setSearch(
      (p) => {
        if (clean) p.delete("propre");
        else p.set("propre", "1");
        return p;
      },
      { replace: true },
    );
  }

  function toggleStat(s: number) {
    const next = new Set(excluded);
    if (next.has(s)) next.delete(s);
    else next.add(s);
    setSearch(
      (p) => {
        if (next.size) p.set("sans", [...next].join(","));
        else p.delete("sans");
        return p;
      },
      { replace: true },
    );
  }

  if (!speciesData) return <LoadingPanels />;
  if (!option || !species) return <p className="text-destructive">Espèce inconnue.</p>;

  const noGender = !!species.raw.noGender;
  const females = candidates.filter((c) => c.sex === "female").length;
  const males = candidates.filter((c) => c.sex === "male").length;
  const possible = noGender ? (candidates.length * (candidates.length - 1)) / 2 : females * males;
  const canMate = !!species.raw.breeding && species.raw.breeding.maturationTime > 0;
  const times = canMate ? breedingTimes(species.raw, tribe.settings.multipliers) : null;
  // D-35, point 3: best value of the line under each stat, on every breedable stat
  const lineBest = (s: number) => Math.max(0, ...candidates.map((c) => pointsOf(c, s) ?? 0));
  const addLink = `/bibliotheque/ajouter?espece=${params.speciesId}`;

  // D-35, point 11: what is missing, what there is, and the way to add it
  const empty =
    stats.length === 0
      ? { title: "Aucune stat choisie", counts: `0 stat sur ${allStats.length}`, missing: "Coche au moins une stat à améliorer.", add: null }
      : plan.pairs.length === 0
        ? noGender
          ? { title: "Aucun couple possible", counts: `${candidates.length} créature${candidates.length > 1 ? "s" : ""}`, missing: "Il faut au moins deux créatures disponibles.", add: "Ajouter une créature" }
          : {
              title: "Aucun couple possible",
              counts: `${females} femelle${females > 1 ? "s" : ""} · ${males} mâle${males > 1 ? "s" : ""}`,
              missing: females === 0 ? "Il manque une femelle." : "Il manque un mâle.",
              add: females === 0 ? "Ajouter une femelle" : "Ajouter un mâle",
            }
        : null;

  return (
    <div className="space-y-6">
      {/* D-35, point 1: head band panel, like the Library's species */}
      <section aria-labelledby="plan-titre" className={cn("bg-card", PANEL_CUT)}>
        <Head className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 id="plan-titre" className="mr-auto min-w-0 text-2xl leading-tight font-semibold [overflow-wrap:anywhere] [font-stretch:65%]">
            Plan d'élevage : {option.label}
          </h1>
          <Button asChild size="sm" variant="outline">
            <Link to={`/bibliotheque?espece=${params.speciesId}`}>
              <ArrowLeft aria-hidden /> Bibliothèque
            </Link>
          </Button>
        </Head>
        {/* the count changes when a stat is ticked: announced to screen readers */}
        <p className="px-3 py-3 text-sm text-muted-foreground" role="status">
          <b className="text-foreground">
            {plan.pairs.length} couple{plan.pairs.length > 1 ? "s" : ""}
          </b>{" "}
          retenu{plan.pairs.length > 1 ? "s" : ""} sur {possible} possible{possible > 1 ? "s" : ""} (
          {noGender
            ? `${candidates.length} créatures`
            : `${females} femelle${females > 1 ? "s" : ""} × ${males} mâle${males > 1 ? "s" : ""}`}
          , non stérilisés)
        </p>
      </section>

      {/* D-35, point 2: two-state switch */}
      <div className="flex items-start gap-3">
        <button
          type="button"
          role="switch"
          aria-checked={clean}
          aria-labelledby="sans-mutations"
          onClick={toggleClean}
          className={cn(
            "mt-0.5 flex h-5 w-10 shrink-0 items-center border px-0.5 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
            clean ? "justify-end border-primary bg-primary/20" : "justify-start border-input",
          )}
        >
          <span className={cn("block size-3.5", clean ? "bg-primary" : "bg-muted-foreground")} />
        </button>
        <div>
          <p id="sans-mutations" className="text-sm font-semibold">
            Sans mutations : {clean ? "activé" : "désactivé"}
          </p>
          <p className="text-sm text-muted-foreground">
            {clean ? "Seules les stats sans mutation comptent : le plan vise le meilleur dino sans aucune mutation." : "Les stats mutées comptent comme les autres."}
          </p>
        </div>
      </div>

      {/* D-35, point 3: clickable column heads, the line's best value under each stat */}
      <div className="max-w-3xl">
        <table className="w-full text-center text-sm">
          <caption className="mb-1 text-left text-sm font-medium">
            Stats à améliorer{" "}
            <span className="font-normal text-muted-foreground">
              ({stats.length} sur {allStats.length}, un clic coche ou décoche)
            </span>
          </caption>
          <thead>
            <tr>
              {allStats.map((s) => (
                <th key={s} className="p-0 font-normal">
                  <button
                    type="button"
                    aria-pressed={!excluded.has(s)}
                    title={STAT_NAMES_FR[s]}
                    onClick={() => toggleStat(s)}
                    className={cn(
                      "w-full border-b-2 px-0.5 py-1.5 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                      excluded.has(s)
                        ? "border-border text-muted-foreground line-through hover:bg-accent"
                        : "border-primary font-semibold text-primary hover:bg-primary/10",
                    )}
                  >
                    <span aria-hidden>{STAT_SHORT_NAMES_FR[s]}</span>
                    <span className="sr-only">{STAT_NAMES_FR[s]}</span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {allStats.map((s) => (
                <td key={s} className={cn("py-1 tabular-nums", excluded.has(s) && "text-muted-foreground")}>
                  {lineBest(s)}
                </td>
              ))}
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={allStats.length} className="pt-1 text-left text-xs text-muted-foreground">
                meilleure valeur de la lignée
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {empty ? (
        // D-35, point 11
        <section aria-labelledby="vide-titre" className={cn("max-w-xl bg-card", PANEL_CUT)}>
          <Head>
            <h2 id="vide-titre" className="text-lg leading-tight font-semibold [font-stretch:75%]">
              {empty.title}
            </h2>
          </Head>
          <div className="space-y-2 px-3 py-3 text-sm">
            <p className="text-muted-foreground">{empty.counts}</p>
            <p>{empty.missing}</p>
            {empty.add && (
              <Button asChild size="sm" variant="outline">
                <Link to={addLink}>{empty.add}</Link>
              </Button>
            )}
          </div>
        </section>
      ) : (
        <ol className="grid gap-4 2xl:grid-cols-2" aria-label="Meilleurs couples">
          {plan.pairs.map((pair, i) => {
            const mother = byId.get(pair.motherId)!;
            const father = byId.get(pair.fatherId)!;
            const level = babyLevels(mother, father, pointsOf);
            const mutatedOnly = clean ? level.mutatedOnly.filter((s) => stats.includes(s)) : [];
            // D-28, as in the Library: green when the value the pair passes on is the line's best without
            // mutation, amber when it is the best thanks to a mutation (and beats the clean one)
            const tintOf = (s: number) => {
              const holders = [mother, father].filter((p) => (pointsOf(p, s) ?? 0) === pair.bestPoints[s]);
              const marks = holders.map((p) => bestMark(bests, s, sampleOf(p, s)));
              return marks.includes("clean") ? "clean" : marks.includes("mutated") ? "mut" : null;
            };
            // D-35, point 9: "20/20" next to the name of a parent that reached the limit
            const capTag = (c: Creature) => {
              const n = total(c);
              if (n < MUTATION_LIMIT) return null;
              return (
                <span
                  className="ml-1 inline-block border border-destructive px-1 text-xs font-semibold text-destructive"
                  title={`${nameOf(c)} a atteint ${MUTATION_LIMIT} mutations : plus de mutation venant de ce parent`}
                >
                  {n}/{MUTATION_LIMIT}
                  <span className="sr-only"> mutations : plafond atteint</span>
                </span>
              );
            };
            const pairName = `${nameOf(mother)} et ${nameOf(father)}`;
            const mateDetail = times
              ? `Lance 3 minuteurs : accouplement, ${times.birth.kind === "gestation" ? "gestation" : "incubation"} (${formatDuration(times.birth.seconds)}), maturation (${formatDuration(times.maturation)})`
              : undefined;
            return (
              <li key={`${pair.motherId}-${pair.fatherId}`}>
                {/* D-35, point 4: cut-corner panel */}
                <article className={cn("h-full bg-card", PANEL_CUT)} aria-label={`Couple ${i + 1} : ${pairName}`}>
                  <Head className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                    <span className="text-muted-foreground">#{i + 1}</span>
                    <h2 className="min-w-0 text-lg leading-tight [overflow-wrap:anywhere] [font-stretch:75%]">
                      <Link to={`/creature/${mother.id}`} className="font-semibold underline-offset-2 hover:underline">
                        {nameOf(mother)}
                      </Link>
                      {capTag(mother)}
                      <span className="text-muted-foreground">{noGender ? " × " : " ♀ × "}</span>
                      <Link to={`/creature/${father.id}`} className="font-semibold underline-offset-2 hover:underline">
                        {nameOf(father)}
                      </Link>
                      {capTag(father)}
                      {!noGender && <span className="text-muted-foreground"> ♂</span>}
                    </h2>
                    {/* D-35, point 5: number of the line's best stats instead of a percentage */}
                    <span
                      className="ml-auto inline-flex items-center gap-0.5 text-xs font-semibold text-gold"
                      title={`score ${percent(pair.score, 0)}`}
                    >
                      {i === 0 && <StarIcon />}
                      {pair.topStats.length}/{stats.length}
                      <span className="sr-only"> meilleures stats de la lignée</span>
                    </span>
                    {/* D-35, point 8: icon only, the detail on hover */}
                    {canMate && (
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="outline"
                        title={mateDetail}
                        aria-label={`Accoupler ${pairName} : lancer les minuteurs`}
                        disabled={mating === `${mother.id}-${father.id}`}
                        onClick={() => void mate(mother, father)}
                      >
                        <Timer aria-hidden />
                      </Button>
                    )}
                  </Head>
                  <div className="space-y-2.5 px-3 py-3">
                    {/* D-35, point 6: tinted cells, points and the value shown in game */}
                    <ul
                      className="grid border-y border-border text-center"
                      style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}
                      aria-label="Meilleures valeurs transmissibles"
                    >
                      {stats.map((s) => {
                        const tint = tintOf(s);
                        const points = pair.bestPoints[s] ?? 0;
                        return (
                          <li
                            key={s}
                            className={cn("min-w-0 px-0.5 py-1.5 tabular-nums", tint && TINT[tint])}
                            title={`${STAT_NAMES_FR[s]} : ${points} points, ${babyValue(species, s, points)} en jeu (meilleur de la lignée : ${plan.linePoints[s]} points)`}
                          >
                            <span className="block text-xs font-normal text-muted-foreground">{STAT_SHORT_NAMES_FR[s]}</span>
                            <span className="block">{points}</span>
                            <span className="block truncate text-xs font-normal">{babyValue(species, s, points)}</span>
                            {tint && <span className="sr-only">{tint === "clean" ? " (meilleure sans mutation)" : " (meilleure avec mutation)"}</span>}
                          </li>
                        );
                      })}
                    </ul>
                    {/* D-35, points 7 and 10: sentences, frequencies, the reserve on a stat mutated on both sides */}
                    <div className="space-y-1 text-sm">
                      <p>
                        Bébé de <b>niveau {level.best}</b>
                        {level.worst < level.best ? `, ${level.best - level.worst} niveaux de moins au pire` : ""}, hors mutation.
                      </p>
                      {mutatedOnly.length > 0 && (
                        <p className="text-mut">
                          Ce niveau garde {mutatedOnly.length > 1 ? "les mutations" : "la mutation"} des deux parents sur{" "}
                          {mutatedOnly.map((s) => STAT_NAMES_FR[s]?.toLowerCase()).join(", ")} : aucun bébé sans mutation n'est possible
                          sur {mutatedOnly.length > 1 ? "ces stats" : "cette stat"}.
                        </p>
                      )}
                      <p className="text-muted-foreground">
                        {oneIn(pair.perfectChance)} aura toutes les meilleures stats du couple ; {oneIn(pair.mutationChance)} portera une
                        mutation.
                      </p>
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
