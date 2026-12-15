import {
  MUTATION_LIMIT,
  STAT_NAMES_FR,
  STAT_SHORT_NAMES_FR,
  STATS_COUNT,
  Stat,
  bestMark,
  breedingTimes,
  formatDuration,
  lineBests,
  planBreeding,
  type BreedingCandidate,
  type Creature,
} from "@ark-breeding/core";
import { Timer } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, redirect, useNavigate, useSearchParams, type ShouldRevalidateFunction } from "react-router";
import { toast } from "sonner";
import { breedableStats, lineSample, mutatedLevelsOf, nameOf, wildPoints } from "~/components/library/species-table";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { PageHeader, Panel } from "~/components/layout/page";
import { ApiError, createTimer, fetchLibrary } from "~/lib/api";
import { libraryMutations, type MutationInfo } from "~/lib/parents";
import { useSpeciesData } from "~/lib/species";
import { cn } from "~/lib/utils";
import type { Route } from "./+types/lineage";

export function meta({}: Route.MetaArgs) {
  return [{ title: "Plan d'élevage — Ark-breeding" }];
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

  if (!speciesData) return <p role="status" className="text-muted-foreground">Chargement…</p>;
  if (!option || !species) return <p className="text-destructive">Espèce inconnue.</p>;

  const females = candidates.filter((c) => c.sex === "female").length;
  const males = candidates.filter((c) => c.sex === "male").length;

  return (
    <div className="space-y-6">
      <PageHeader
        back={{ to: `/bibliotheque?espece=${params.speciesId}`, label: "Bibliothèque" }}
        title={`Plan d'élevage : ${option.label}`}
        subtitle={
          <>
            {species.raw.noGender
              ? `${candidates.length} créatures disponibles`
              : `${females} femelle${females > 1 ? "s" : ""} et ${males} mâle${males > 1 ? "s" : ""} disponibles`}{" "}
            (non stérilisés)
          </>
        }
      />

      <div className="space-y-1">
        <Button type="button" size="sm" variant={clean ? "default" : "outline"} aria-pressed={clean} onClick={toggleClean}>
          Sans mutations
        </Button>
        <p className="text-sm text-muted-foreground">
          {clean
            ? "Les stats mutées ne comptent pas : le plan vise le meilleur dino sans aucune mutation."
            : "Active-le pour viser le meilleur dino sans aucune mutation."}
        </p>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Stats à améliorer</legend>
        <div className="flex flex-wrap gap-2">
          {allStats.map((s) => {
            const on = !excluded.has(s);
            return (
              <Button
                key={s}
                type="button"
                size="sm"
                variant={on ? "default" : "outline"}
                aria-pressed={on}
                onClick={() => toggleStat(s)}
              >
                {STAT_NAMES_FR[s]}
              </Button>
            );
          })}
        </div>
      </fieldset>

      {stats.length === 0 ? (
        <p className="text-muted-foreground">Choisis au moins une stat.</p>
      ) : plan.pairs.length === 0 ? (
        <p className="py-6 text-center text-muted-foreground">
          Il faut au moins une femelle et un mâle disponibles pour proposer un couple.
        </p>
      ) : (
        <ol className="grid gap-4 2xl:grid-cols-2" aria-label="Meilleurs couples">
          {plan.pairs.map((pair, i) => {
            const mother = byId.get(pair.motherId)!;
            const father = byId.get(pair.fatherId)!;
            const capped = [mother, father].filter((p) => total(p) >= MUTATION_LIMIT);
            const level = babyLevels(mother, father, pointsOf);
            const mutatedOnly = clean ? level.mutatedOnly.filter((s) => stats.includes(s)) : [];
            // D-28, as in the Library: green when the value the pair passes on is the line's best without
            // mutation, amber when it is the best thanks to a mutation (and beats the clean one)
            const tintOf = (s: number) => {
              const holders = [mother, father].filter((p) => (pointsOf(p, s) ?? 0) === pair.bestPoints[s]);
              const marks = holders.map((p) => bestMark(bests, s, sampleOf(p, s)));
              return marks.includes("clean") ? "clean" : marks.includes("mutated") ? "mut" : null;
            };
            return (
              <li key={`${pair.motherId}-${pair.fatherId}`}>
                <Panel
                  title={
                    <>
                      <span className="text-muted-foreground">#{i + 1}</span>{" "}
                      <Link to={`/creature/${mother.id}`} className="underline-offset-2 hover:underline">
                        {nameOf(mother)}
                      </Link>
                      {species.raw.noGender ? " × " : " ♀ × ♂ "}
                      <Link to={`/creature/${father.id}`} className="underline-offset-2 hover:underline">
                        {nameOf(father)}
                      </Link>
                    </>
                  }
                  actions={<Badge variant="secondary">Score {percent(pair.score, 0)}</Badge>}
                  bodyClassName="space-y-3"
                >
                    <ul className="flex flex-wrap gap-2" aria-label="Meilleures valeurs transmissibles">
                      {stats.map((s) => {
                        const tint = tintOf(s);
                        return (
                          <li
                            key={s}
                            className={cn(
                              "border px-2 py-1 text-sm tabular-nums",
                              tint === "clean" && "border-clean/50 bg-clean/15 font-semibold text-clean",
                              tint === "mut" && "border-mut/50 bg-mut/15 font-semibold text-mut",
                            )}
                            title={`${STAT_NAMES_FR[s]} : ${pair.bestPoints[s]} points (meilleur de la lignée : ${plan.linePoints[s]})${tint === "clean" ? " — meilleure valeur sans mutation de la lignée" : tint === "mut" ? " — meilleure valeur avec mutation de la lignée" : ""}`}
                          >
                            {STAT_SHORT_NAMES_FR[s]} {pair.bestPoints[s]}
                            {tint && (
                              <span className="sr-only">
                                {" "}
                                ({tint === "mut" ? "meilleure avec mutation" : "meilleure sans mutation"})
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                    <p className="text-sm">
                      Bébé avec toutes les meilleures stats : <span className="font-semibold">niveau {level.best}</span>
                      {level.worst < level.best && (
                        <span className="text-muted-foreground">
                          {" "}
                          (entre {level.worst} et {level.best} selon l'héritage, hors mutation)
                        </span>
                      )}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {pair.topStats.length} / {stats.length} meilleures stats de la lignée · bébé avec toutes les meilleures
                      stats du couple : <span className="text-foreground">{percent(pair.perfectChance)}</span> · mutation :{" "}
                      <span className="text-foreground">{percent(pair.mutationChance)}</span>
                    </p>
                    {species.raw.breeding && species.raw.breeding.maturationTime > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={mating === `${mother.id}-${father.id}`}
                        onClick={() => void mate(mother, father)}
                      >
                        <Timer className="size-4" aria-hidden /> Accoupler : lancer les minuteurs
                      </Button>
                    )}
                    {mutatedOnly.length > 0 && (
                      <p className="text-sm text-mut">
                        Les deux parents ont des mutations sur {mutatedOnly.map((s) => STAT_NAMES_FR[s]).join(", ")} : pas
                        de bébé sans mutation possible sur {mutatedOnly.length > 1 ? "ces stats" : "cette stat"}.
                      </p>
                    )}
                    {capped.length > 0 && (
                      <p className="text-sm text-destructive">
                        {capped.map(nameOf).join(" et ")} {capped.length > 1 ? "ont" : "a"} atteint {MUTATION_LIMIT} mutations :
                        plus de mutation venant de {capped.length > 1 ? "ces parents" : "ce parent"}.
                      </p>
                    )}
                </Panel>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
