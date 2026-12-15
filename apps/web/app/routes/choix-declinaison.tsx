// PAGE DE CHOIX TEMPORAIRE : déclinaison de la direction D-35 (« Console de tribu ») à toutes les pages.
// Points 1 à 12 : plan d'élevage (EF-12, EF-13, D-29, D-34) ; 13 et suivants : les autres pages.
// Un seul fichier jetable, hors menu, noindex. Rien ici n'est utilisé par la production : à
// supprimer avec sa ligne de routes.ts une fois le choix fait (docs/ETAT.md).
import {
  MUTATION_LIMIT,
  OFFICIAL_SERVER_SETTINGS,
  STAT_NAMES_FR,
  STAT_SHORT_NAMES_FR,
  STATS_COUNT,
  Stat,
  breedingTimes,
  formatDuration,
  planBreeding,
  type BreedingCandidate,
  type BreedingPair,
  type BreedingTimes,
  type Creature,
  type PreparedSpecies,
  SEX_LABELS,
  STAT_DISPLAY_ORDER,
  buildPedigree,
  calculateStatValue,
  isPercentageStat,
  pedigreeGenerations,
  type LibraryResponse,
  type Timer as TimerItem,
  type TimerKind,
  type TribeDetail,
  type TribeMember,
} from "@ark-breeding/core";
import { ArrowLeft, Copy, Send, Timer, TriangleAlert } from "lucide-react";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { ArkCreatureImage } from "~/components/colors/ark-image";
import { regionColors } from "~/components/colors/regions";
import { Gauge } from "~/components/layout/page";
import { PedigreeTree } from "~/components/library/pedigree-tree";
import { analyseLine, breedableStats, mutatedLevelsOf, StarIcon, stackLabel, wildPoints } from "~/components/library/species-table";
import { TamingCreature } from "~/components/taming/creature";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { PANEL_CUT } from "~/components/taming/panel";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Panel } from "~/components/layout/page";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "~/components/ui/table";
import { fetchCurrentTribe, fetchCurrentUser, fetchLibrary, fetchTimers } from "~/lib/api";
import { creatureMutations, libraryMutations } from "~/lib/parents";
import { formatDuration as formatPageDuration, formatStat, speciesPageData } from "~/lib/species-page";
import { useSpeciesData, type SpeciesData } from "~/lib/species";
import { cn } from "~/lib/utils";
import type { Route } from "./+types/choix-declinaison";

export function meta() {
  return [{ title: "Choix : déclinaison du design" }, { name: "robots", content: "noindex" }];
}

/** Vraies données du joueur connecté ; sans session, la page montre un exemple signalé comme tel. */
export async function clientLoader() {
  try {
    const user = await fetchCurrentUser();
    if (!user) return { real: null };
    const [library, timers, tribe] = await Promise.all([fetchLibrary(), fetchTimers(), fetchCurrentTribe()]);
    const real: { library: LibraryResponse; timers: TimerItem[]; tribe: TribeDetail } = { library, timers, tribe };
    return { real };
  } catch {
    return { real: null };
  }
}

/* ------------------------------------------------------------------ données d'exemple */

const SPECIES_ID = "Rex_Character_BP";
const REX_STATS: number[] = [Stat.Health, Stat.Stamina, Stat.Oxygen, Stat.Food, Stat.Weight, Stat.MeleeDamage];

/** w = niveaux sauvages, m = niveaux mutés (+2 par mutation), dans l'ordre PV, End., O₂, Nour., Poids, Mêlée. */
function rex(name: string, sex: "male" | "female", w: number[], m: number[], mutMother: number, mutFather: number): Creature {
  const levelsWild = Array<number>(STATS_COUNT).fill(0);
  const levelsMutated = Array<number>(STATS_COUNT).fill(0);
  REX_STATS.forEach((s, i) => {
    levelsWild[s] = w[i]!;
    levelsMutated[s] = m[i]!;
  });
  return {
    id: `exemple-${name}`, tribeId: "exemple", speciesId: SPECIES_ID, name, sex, status: "available", kind: "tamed",
    level: 1 + w.reduce((a, b) => a + b, 0) + m.reduce((a, b) => a + b, 0),
    levelsWild, levelsMutated, levelsDom: Array<number>(STATS_COUNT).fill(0), statValues: Array<number>(STATS_COUNT).fill(0),
    tamingEffectiveness: 1, imprintingBonus: 0, mutationsMother: mutMother, mutationsFather: mutFather,
    colors: [0, 0, 0, 0, 0, 0], neutered: false, arkId: null, motherArkId: null, fatherArkId: null, motherName: null, fatherName: null,
    extractionUnique: true, motherId: null, fatherId: null, createdAt: "2026-12-14T00:00:00.000Z", updatedAt: "2026-12-14T00:00:00.000Z",
  };
}

// données d'exemple, pas la bibliothèque de Dylan : 4 femelles, 4 mâles, Ronce à 20 mutations,
// Brume et Tarn mutées toutes deux sur le poids
const EXAMPLE: Creature[] = [
  rex("Cendre", "female", [38, 20, 14, 25, 22, 30], [0, 0, 0, 0, 0, 0], 0, 0),
  rex("Brume", "female", [30, 31, 20, 18, 34, 24], [0, 0, 0, 0, 2, 0], 1, 0),
  rex("Ronce", "female", [22, 24, 28, 27, 20, 26], [4, 0, 0, 6, 0, 0], 12, 8),
  rex("Silex", "female", [22, 18, 16, 21, 30, 28], [0, 0, 0, 0, 0, 0], 1, 0),
  rex("Basalte", "male", [34, 27, 24, 29, 28, 33], [0, 0, 0, 0, 0, 2], 0, 2),
  rex("Orage", "male", [28, 26, 22, 30, 32, 22], [0, 0, 0, 0, 0, 0], 0, 0),
  rex("Tarn", "male", [20, 30, 26, 20, 32, 30], [0, 0, 0, 0, 4, 0], 3, 0),
  rex("Lierre", "male", [36, 16, 28, 24, 18, 20], [0, 0, 0, 0, 0, 0], 0, 1),
];

/* ------------------------------------------------------------------ calcul : copie de lineage.tsx */

const percent = (x: number, digits = 1) => `${(x * 100).toLocaleString("fr-FR", { maximumFractionDigits: digits })} %`;
const oneIn = (p: number) => (p > 0 ? `1 sur ${Math.round(1 / p).toLocaleString("fr-FR")}` : "aucun");

type PointsOf = (c: Creature, s: number) => number | null;

function toCandidate(c: Creature, stats: number[], pointsOf: PointsOf, mother: number, father: number): BreedingCandidate {
  const points = Array<number>(12).fill(0);
  for (const s of stats) points[s] = pointsOf(c, s) ?? 0;
  return { id: c.id, name: c.name, sex: c.sex, points, mutationsMother: mother, mutationsFather: father };
}

/** Copié de lineage.tsx. */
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

interface Env {
  stats: number[];
  clean: boolean;
  pointsOf: PointsOf;
  linePoints: number[];
  total: (c: Creature) => number;
  isMutated: (c: Creature, s: number) => boolean;
}
interface PairData {
  rank: number;
  mother: Creature;
  father: Creature;
  pair: BreedingPair;
  level: { best: number; worst: number };
  /** stats mutées chez les deux parents (mode « Sans mutations », D-29) */
  mutatedOnly: number[];
  /** parents ayant atteint 20 mutations */
  capped: Creature[];
  env: Env;
}

function buildPairs(
  line: Creature[],
  counters: ReturnType<typeof libraryMutations>,
  o: { stats: number[]; clean: boolean; limit?: number; only?: [string, string] },
): PairData[] {
  const { stats, clean } = o;
  const total = (c: Creature) => (counters.get(c.id)?.mother ?? 0) + (counters.get(c.id)?.father ?? 0);
  const isMutated = (c: Creature, s: number) => mutatedLevelsOf(c, s, counters.get(c.id)) > 0;
  const pointsOf: PointsOf = (c, s) => (clean && isMutated(c, s) ? null : wildPoints(c, s));
  const byId = new Map(line.map((c) => [c.id, c]));
  const plan = planBreeding(
    line.filter((c) => !c.neutered).map((c) => toCandidate(c, stats, pointsOf, counters.get(c.id)?.mother ?? 0, counters.get(c.id)?.father ?? 0)),
    stats,
    { limit: o.only ? 99 : (o.limit ?? 5) },
  );
  const env: Env = { stats, clean, pointsOf, linePoints: plan.linePoints, total, isMutated };
  return plan.pairs
    .map((pair, i) => ({ pair, rank: i + 1 }))
    .filter(({ pair }) => !o.only || (pair.motherId === o.only[0] && pair.fatherId === o.only[1]))
    .map(({ pair, rank }) => {
      const mother = byId.get(pair.motherId)!;
      const father = byId.get(pair.fatherId)!;
      const level = babyLevels(mother, father, pointsOf);
      return {
        rank, mother, father, pair, env,
        level,
        mutatedOnly: clean ? level.mutatedOnly.filter((s) => stats.includes(s)) : [],
        capped: [mother, father].filter((p) => total(p) >= MUTATION_LIMIT),
      };
    });
}

const tintOf = (pd: PairData, s: number): "clean" | "mut" | null => {
  if (!pd.pair.topStats.includes(s)) return null;
  const holders = [pd.mother, pd.father].filter((p) => (pd.env.pointsOf(p, s) ?? 0) === pd.pair.bestPoints[s]);
  return holders.some((p) => !pd.env.isMutated(p, s)) ? "clean" : "mut";
};
const TINT = { clean: "bg-clean/15 font-bold text-clean", mut: "bg-mut/15 font-semibold text-mut" } as const;
const pts = (pd: PairData, p: Creature, s: number) => pd.env.pointsOf(p, s) ?? 0;

/* ------------------------------------------------------------------ contexte de la page */

interface X {
  label: string;
  species: PreparedSpecies;
  times: BreedingTimes | null;
  allStats: number[];
  stats: number[];
  excluded: Set<number>;
  clean: boolean;
  setClean(v: boolean): void;
  toggleStat(s: number): void;
  setExcluded(s: Set<number>): void;
  line: Creature[];
  pairs: PairData[];
  /** meilleure valeur de la lignée, toutes les stats */
  lineBest: number[];
  /** un couple précis, avec ou sans mutations, sur toutes les stats */
  pairOf(mother: string, father: string, clean: boolean): PairData;
  mutatedCount: { stats: number; dinos: number };
}
const Ctx = createContext<X | null>(null);
const useX = () => useContext(Ctx)!;

function mateDemo(pd: PairData) {
  toast(`Exemple : aucun minuteur n'est lancé pour ${pd.mother.name} × ${pd.father.name}.`);
}

/* ------------------------------------------------------------------ éléments « actuel » (copiés de lineage.tsx) */

function ValuesActual({ pd }: { pd: PairData }) {
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Meilleures valeurs transmissibles">
      {pd.env.stats.map((s) => {
        const tint = tintOf(pd, s);
        return (
          <li
            key={s}
            className={cn(
              "border px-2 py-1 text-sm tabular-nums",
              tint === "clean" && "border-clean/50 bg-clean/15 font-semibold text-clean",
              tint === "mut" && "border-mut/50 bg-mut/15 font-semibold text-mut",
            )}
            title={`${STAT_NAMES_FR[s]} : ${pd.pair.bestPoints[s]} points (meilleur de la lignée : ${pd.env.linePoints[s]})`}
          >
            {STAT_SHORT_NAMES_FR[s]} {pd.pair.bestPoints[s]}
            {tint && <span className="sr-only"> (meilleure valeur de la lignée{tint === "mut" ? ", venue d'une mutation" : ""})</span>}
          </li>
        );
      })}
    </ul>
  );
}

function BabyActual({ pd }: { pd: PairData }) {
  const { stats } = pd.env;
  return (
    <>
      <p className="text-sm">
        Bébé avec toutes les meilleures stats : <span className="font-semibold">niveau {pd.level.best}</span>
        {pd.level.worst < pd.level.best && (
          <span className="text-muted-foreground"> (entre {pd.level.worst} et {pd.level.best} selon l'héritage, hors mutation)</span>
        )}
      </p>
      <p className="text-sm text-muted-foreground">
        {pd.pair.topStats.length} / {stats.length} meilleures stats de la lignée · bébé avec toutes les meilleures stats du couple :{" "}
        <span className="text-foreground">{percent(pd.pair.perfectChance)}</span> · mutation :{" "}
        <span className="text-foreground">{percent(pd.pair.mutationChance)}</span>
      </p>
    </>
  );
}

function MateActual({ pd }: { pd: PairData }) {
  return (
    <Button type="button" size="sm" variant="outline" onClick={() => mateDemo(pd)}>
      <Timer className="size-4" aria-hidden /> Accoupler : lancer les minuteurs
    </Button>
  );
}

const cappedText = (pd: PairData) =>
  `${pd.capped.map((p) => p.name).join(" et ")} ${pd.capped.length > 1 ? "ont" : "a"} atteint ${MUTATION_LIMIT} mutations : plus de mutation venant de ${pd.capped.length > 1 ? "ces parents" : "ce parent"}.`;
const mutatedOnlyText = (pd: PairData) =>
  `Les deux parents ont des mutations sur ${pd.mutatedOnly.map((s) => STAT_NAMES_FR[s]).join(", ")} : pas de bébé sans mutation possible sur ${pd.mutatedOnly.length > 1 ? "ces stats" : "cette stat"}.`;

function AlertsActual({ pd }: { pd: PairData }) {
  return (
    <>
      {pd.mutatedOnly.length > 0 && <p className="text-sm text-mut">{mutatedOnlyText(pd)}</p>}
      {pd.capped.length > 0 && <p className="text-sm text-destructive">{cappedText(pd)}</p>}
    </>
  );
}

function Nm({ c }: { c: Creature }) {
  return <span className="underline-offset-2 hover:underline">{c.name}</span>;
}

function PairActual({ pd }: { pd: PairData }) {
  return (
    <Panel
      title={
        <>
          <span className="text-muted-foreground">#{pd.rank}</span> <Nm c={pd.mother} /> ♀ × ♂ <Nm c={pd.father} />
        </>
      }
      actions={<Badge variant="secondary">Score {percent(pd.pair.score, 0)}</Badge>}
      bodyClassName="space-y-3"
    >
      <ValuesActual pd={pd} />
      <BabyActual pd={pd} />
      <MateActual pd={pd} />
      <AlertsActual pd={pd} />
    </Panel>
  );
}

/* ------------------------------------------------------------------ éléments proposés */

const Head = ({ children, className }: { children: ReactNode; className?: string }) => (
  <header className={cn("border-b-2 border-primary bg-panel-2 px-3 py-2", className)}>{children}</header>
);
const Names = ({ pd }: { pd: PairData }) => (
  <>
    <span className="font-semibold">{pd.mother.name}</span> <span className="text-muted-foreground">♀ ×</span>{" "}
    <span className="font-semibold">{pd.father.name}</span> <span className="text-muted-foreground">♂</span>
  </>
);

/** Valeurs, A : case teintée comme la Bibliothèque (vert sans mutation, ambre avec). */
function ValuesA({ pd, flag }: { pd: PairData; flag?: boolean }) {
  const { stats } = pd.env;
  return (
    <ul
      className="grid border-y border-border text-center"
      style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}
      aria-label="Meilleures valeurs transmissibles"
    >
      {stats.map((s) => {
        const tint = tintOf(pd, s);
        const lost = flag && pd.mutatedOnly.includes(s);
        return (
          <li
            key={s}
            className={cn("px-0.5 py-1.5 tabular-nums", tint && TINT[tint], lost && "border-x border-dashed border-mut text-mut")}
            title={`${STAT_NAMES_FR[s]} : ${pd.pair.bestPoints[s]} points (meilleur de la lignée : ${pd.env.linePoints[s]})`}
          >
            <span className="block text-xs font-normal text-muted-foreground">{STAT_SHORT_NAMES_FR[s]}</span>
            <span className="block">{lost ? "–" : pd.pair.bestPoints[s]}</span>
            {tint && <span className="sr-only">{tint === "clean" ? " (meilleure sans mutation)" : " (meilleure avec mutation)"}</span>}
            {lost && <span className="sr-only"> (mutée chez les deux parents)</span>}
          </li>
        );
      })}
    </ul>
  );
}

/** Valeurs, B : la valeur et le parent qui la donne. */
function ValuesB({ pd }: { pd: PairData }) {
  const { stats } = pd.env;
  return (
    <ul className="grid border-y border-border text-center" style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }} aria-label="Meilleures valeurs transmissibles">
      {stats.map((s) => {
        const best = pd.pair.bestPoints[s]!;
        const a = pts(pd, pd.mother, s) === best;
        const b = pts(pd, pd.father, s) === best;
        const from = a && b ? "♀♂" : a ? "♀" : "♂";
        const tint = tintOf(pd, s);
        return (
          <li key={s} className={cn("px-0.5 py-1.5 tabular-nums", tint === "clean" && "text-clean", tint === "mut" && "text-mut")} title={`${STAT_NAMES_FR[s]} : ${best} points, donnés par ${a && b ? "les deux parents" : a ? pd.mother.name : pd.father.name}`}>
            <span className="block text-xs font-normal text-muted-foreground">{STAT_SHORT_NAMES_FR[s]}</span>
            <span className={cn("block", tint && "font-bold")}>{best}</span>
            <span className="block text-xs text-muted-foreground" aria-label={a && b ? "les deux" : a ? "mère" : "père"}>{from}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Valeurs, C : la valeur et l'écart avec la meilleure de la lignée. */
function ValuesC({ pd }: { pd: PairData }) {
  const { stats, linePoints } = pd.env;
  return (
    <ul className="grid border-y border-border text-center" style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }} aria-label="Meilleures valeurs transmissibles">
      {stats.map((s) => {
        const gap = (linePoints[s] ?? 0) - pd.pair.bestPoints[s]!;
        return (
          <li key={s} className="px-0.5 py-1.5 tabular-nums" title={`${STAT_NAMES_FR[s]} : ${pd.pair.bestPoints[s]} points, meilleur de la lignée ${linePoints[s]}`}>
            <span className="block text-xs text-muted-foreground">{STAT_SHORT_NAMES_FR[s]}</span>
            <span className="block font-semibold">{pd.pair.bestPoints[s]}</span>
            <span className={cn("block text-xs", gap === 0 ? "text-clean" : "text-muted-foreground")}>{gap === 0 ? "max" : `−${gap}`}</span>
          </li>
        );
      })}
    </ul>
  );
}

function BabyA({ pd }: { pd: PairData }) {
  const { stats } = pd.env;
  const items: [string, string, string?][] = [
    ["Niveau du bébé", String(pd.level.best), pd.level.worst < pd.level.best ? `de ${pd.level.worst} à ${pd.level.best} selon l'héritage` : undefined],
    ["Meilleures stats", `${pd.pair.topStats.length}/${stats.length}`, "de la lignée"],
    ["Bébé parfait", percent(pd.pair.perfectChance), "toutes celles du couple"],
    ["Mutation", percent(pd.pair.mutationChance), "au moins une"],
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-2 @md:grid-cols-4">
      {items.map(([t, v, sub]) => (
        <div key={t} className="min-w-0">
          <dt className="text-xs text-muted-foreground">{t}</dt>
          <dd className="text-xl leading-tight font-semibold [font-stretch:75%]">{v}</dd>
          {sub && <dd className="text-xs text-muted-foreground">{sub}</dd>}
        </div>
      ))}
    </dl>
  );
}

function BabyB({ pd }: { pd: PairData }) {
  return (
    <div className="space-y-1 text-sm">
      <p>
        Bébé de <b>niveau {pd.level.best}</b>
        {pd.level.worst < pd.level.best ? `, ${pd.level.best - pd.level.worst} niveaux de moins au pire` : ""}, hors mutation.
      </p>
      <p className="text-muted-foreground">
        {oneIn(pd.pair.perfectChance)} aura toutes les meilleures stats du couple ; {oneIn(pd.pair.mutationChance)} portera une mutation.
      </p>
    </div>
  );
}

function BabyC({ pd }: { pd: PairData }) {
  const { lineBest } = useX();
  const ideal = 1 + REX_STATS.reduce((a, s) => a + (lineBest[s] ?? 0), 0);
  const left = (pd.level.worst / ideal) * 100;
  return (
    <div className="space-y-1.5 text-sm">
      <div
        className="relative h-2.5 border border-input"
        role="img"
        aria-label={`Niveau du bébé entre ${pd.level.worst} et ${pd.level.best}, sur ${ideal} pour le bébé idéal de la lignée`}
      >
        <span className="absolute inset-y-0 left-0 bg-primary/30" style={{ width: `${left}%` }} />
        <span className="absolute inset-y-0 bg-primary" style={{ left: `${left}%`, width: `${((pd.level.best - pd.level.worst) / ideal) * 100}%` }} />
      </div>
      <p className="flex flex-wrap justify-between gap-x-3 text-xs text-muted-foreground">
        <span>
          Niveau <b className="text-foreground">{pd.level.best}</b> au mieux, {pd.level.worst} au pire
        </span>
        <span>idéal de la lignée : {ideal}</span>
      </p>
      <p className="text-muted-foreground">
        Parfait : <span className="text-foreground">{percent(pd.pair.perfectChance)}</span> · mutation :{" "}
        <span className="text-foreground">{percent(pd.pair.mutationChance)}</span>
      </p>
    </div>
  );
}

/** Accoupler, A : le bouton et ce qu'il lance. */
function MateA({ pd }: { pd: PairData }) {
  const { times } = useX();
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
      <Button type="button" size="sm" variant="outline" onClick={() => mateDemo(pd)}>
        <Timer aria-hidden /> Accoupler
      </Button>
      {times && (
        <p className="text-sm text-muted-foreground">
          {times.birth.kind === "gestation" ? "Gestation" : "Incubation"} {formatDuration(times.birth.seconds)}, puis maturation {formatDuration(times.maturation)}
        </p>
      )}
    </div>
  );
}

/** Accoupler, B : une icône dans la ligne, le détail au survol. */
function MateB({ pd }: { pd: PairData }) {
  const { times } = useX();
  const detail = times ? `Lance 3 minuteurs : accouplement, ${times.birth.kind === "gestation" ? "gestation" : "incubation"} (${formatDuration(times.birth.seconds)}), maturation (${formatDuration(times.maturation)})` : "";
  return (
    <Button type="button" size="icon-sm" variant="outline" title={detail} aria-label={`Accoupler ${pd.mother.name} et ${pd.father.name} : lancer les minuteurs`} onClick={() => mateDemo(pd)}>
      <Timer aria-hidden />
    </Button>
  );
}

/** Accoupler, C : deux temps, la confirmation dit ce qui va démarrer. */
function MateC({ pd }: { pd: PairData }) {
  const [ask, setAsk] = useState(false);
  if (!ask)
    return (
      <Button type="button" size="sm" variant="outline" onClick={() => setAsk(true)}>
        <Timer aria-hidden /> Accoupler
      </Button>
    );
  return (
    <div className="space-y-1.5 border-l-2 border-primary pl-3">
      <p className="text-sm">
        Lancer 3 minuteurs pour {pd.mother.name} × {pd.father.name} : accouplement, naissance, maturation ?
      </p>
      <div className="flex gap-2">
        <Button type="button" size="sm" onClick={() => { mateDemo(pd); setAsk(false); }}>
          Lancer
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setAsk(false)}>
          Annuler
        </Button>
      </div>
    </div>
  );
}

/** Alertes de couple, A : bandeau à liseré. */
function AlertsA({ pd }: { pd: PairData }) {
  return (
    <>
      {pd.capped.length > 0 && (
        <p className="border-l-4 border-destructive bg-destructive/10 px-3 py-2 text-sm">
          <b className="text-destructive">Plafond atteint.</b> {pd.capped.map((p) => `${p.name} : ${pd.env.total(p)} mutations sur ${MUTATION_LIMIT}`).join(" ; ")}. Aucune nouvelle mutation ne viendra de {pd.capped.length > 1 ? "ces parents" : "ce parent"}.
        </p>
      )}
      {pd.mutatedOnly.length > 0 && (
        <p className="border-l-4 border-mut bg-mut/10 px-3 py-2 text-sm">
          <b className="text-mut">Pas de bébé propre sur {pd.mutatedOnly.map((s) => STAT_NAMES_FR[s]).join(", ")}.</b> Les deux parents ont muté cette stat.
        </p>
      )}
    </>
  );
}

/** Pastille de plafond collée au nom du parent (alerte B). */
function CapTag({ pd, c }: { pd: PairData; c: Creature }) {
  const n = pd.env.total(c);
  if (n < MUTATION_LIMIT) return null;
  return (
    <span className="ml-1 inline-block border border-destructive px-1 text-xs font-semibold text-destructive" title={`${c.name} a atteint ${MUTATION_LIMIT} mutations : plus de mutation venant de ce parent`}>
      {n}/{MUTATION_LIMIT}
      <span className="sr-only"> mutations : plafond atteint</span>
    </span>
  );
}

/** Panneau d'un couple, A. */
function PairA({ pd }: { pd: PairData }) {
  return (
    <article className={cn("bg-card", PANEL_CUT)} aria-label={`Couple ${pd.rank} : ${pd.mother.name} et ${pd.father.name}`}>
      <Head className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <span className="text-xl font-semibold text-muted-foreground [font-stretch:65%]">#{pd.rank}</span>
        <h3 className="text-lg leading-tight [font-stretch:75%]">
          <Names pd={pd} />
        </h3>
        <span className="ml-auto text-sm text-muted-foreground">
          score <b className="text-foreground">{percent(pd.pair.score, 0)}</b>
        </span>
      </Head>
      <div className="space-y-2.5 px-3 py-3">
        <ValuesA pd={pd} />
        <p className="text-sm">
          Niveau <b>{pd.level.best}</b>
          {pd.level.worst < pd.level.best && <span className="text-muted-foreground"> ({pd.level.worst} à {pd.level.best})</span>}
          <span className="text-muted-foreground"> · parfait </span>
          <b>{percent(pd.pair.perfectChance)}</b>
          <span className="text-muted-foreground"> · mutation </span>
          <b>{percent(pd.pair.mutationChance)}</b>
        </p>
        <MateA pd={pd} />
        <AlertsA pd={pd} />
      </div>
    </article>
  );
}

/** Panneau de couples en lignes de tableau serré, B. */
function PairsB({ list }: { list: PairData[] }) {
  const stats = list[0]?.env.stats ?? [];
  const sticky = "sticky left-0 z-10 bg-card shadow-[1px_0_0_var(--border)]";
  return (
    <section className={cn("bg-card", PANEL_CUT)} aria-label="Meilleurs couples">
      <Head>
        <h3 className="text-lg leading-tight font-semibold [font-stretch:75%]">Meilleurs couples</h3>
      </Head>
      <Table className="text-[0.92rem]">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={cn(sticky, "min-w-32")}>Couple</TableHead>
            {stats.map((s) => (
              <TableHead key={s} className="text-right" title={STAT_NAMES_FR[s]}>
                <span aria-hidden>{STAT_SHORT_NAMES_FR[s]}</span>
                <span className="sr-only">{STAT_NAMES_FR[s]}</span>
              </TableHead>
            ))}
            <TableHead className="text-right" title="Niveau du bébé avec toutes les meilleures stats">Niv.</TableHead>
            <TableHead className="text-right" title="Probabilité d'un bébé avec toutes les meilleures stats du couple">Parf.</TableHead>
            <TableHead className="text-right" title="Probabilité d'au moins une mutation">Mut.</TableHead>
            <TableHead className="w-10" aria-label="Accoupler" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {list.map((pd) => (
            <TableRow key={pd.pair.motherId + pd.pair.fatherId} className="group hover:bg-accent">
              <th scope="row" className={cn(sticky, "p-2 text-left align-middle font-normal whitespace-normal group-hover:bg-accent")}>
                <span className="mr-1.5 text-muted-foreground">{pd.rank}</span>
                <span className="font-semibold">{pd.mother.name}</span>
                <CapTag pd={pd} c={pd.mother} />
                <span className="text-muted-foreground"> ♀ × </span>
                <span className="font-semibold">{pd.father.name}</span>
                <CapTag pd={pd} c={pd.father} />
                <span className="text-muted-foreground"> ♂</span>
              </th>
              {stats.map((s) => {
                const tint = tintOf(pd, s);
                const lost = pd.mutatedOnly.includes(s);
                return (
                  <TableCell key={s} className={cn("text-right whitespace-nowrap tabular-nums", tint && TINT[tint], lost && "text-mut")} title={lost ? "Mutée chez les deux parents" : undefined}>
                    {lost ? "M×2" : pd.pair.bestPoints[s]}
                    {tint && <span className="sr-only">{tint === "clean" ? " (meilleure sans mutation)" : " (meilleure avec mutation)"}</span>}
                  </TableCell>
                );
              })}
              <TableCell className="text-right font-semibold">{pd.level.best}</TableCell>
              <TableCell className="text-right whitespace-nowrap">{percent(pd.pair.perfectChance)}</TableCell>
              <TableCell className={cn("text-right whitespace-nowrap", pd.capped.length > 0 && "text-destructive")}>{percent(pd.pair.mutationChance)}</TableCell>
              <TableCell>
                <MateB pd={pd} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  );
}

/** Comparatif mère / père stat par stat, C. */
function PairC({ pd }: { pd: PairData }) {
  const { stats } = pd.env;
  return (
    <article className={cn("bg-card", PANEL_CUT)} aria-label={`Couple ${pd.rank} : ${pd.mother.name} et ${pd.father.name}`}>
      <Head className="flex items-baseline gap-x-3">
        <span className="text-xl font-semibold text-muted-foreground [font-stretch:65%]">#{pd.rank}</span>
        <span className="text-sm text-muted-foreground">score {percent(pd.pair.score, 0)}</span>
      </Head>
      <div className="space-y-2.5 px-3 py-3">
        <table className="w-full text-[0.92rem]">
          <thead>
            <tr className="border-b text-xs text-muted-foreground">
              <td className="py-1" />
              <th scope="col" className="max-w-24 truncate py-1 text-right font-semibold text-foreground" title={pd.mother.name}>♀ {pd.mother.name}</th>
              <th scope="col" className="max-w-24 truncate py-1 text-right font-semibold text-foreground" title={pd.father.name}>♂ {pd.father.name}</th>
              <th scope="col" className="py-1 pl-2 text-right font-normal">Transmis</th>
            </tr>
          </thead>
          <tbody>
            {stats.map((s) => {
              const a = pts(pd, pd.mother, s);
              const b = pts(pd, pd.father, s);
              const tint = tintOf(pd, s);
              const cell = (p: Creature, v: number) =>
                cn("py-0.5 text-right tabular-nums", v === Math.max(a, b) ? "font-semibold" : "text-muted-foreground", pd.env.isMutated(p, s) && "text-mut");
              return (
                <tr key={s} className="border-b border-border/50 last:border-0">
                  <th scope="row" className="py-0.5 text-left font-normal text-muted-foreground">{STAT_NAMES_FR[s]}</th>
                  <td className={cell(pd.mother, a)}>{a}</td>
                  <td className={cell(pd.father, b)}>{b}</td>
                  <td className={cn("py-0.5 pl-2 text-right tabular-nums", tint && TINT[tint])}>
                    {Math.max(a, b)}
                    {tint && <span className="sr-only">{tint === "clean" ? " (meilleure sans mutation)" : " (meilleure avec mutation)"}</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="text-sm">
          Niveau <b>{pd.level.best}</b> <span className="text-muted-foreground">· parfait </span>
          <b>{percent(pd.pair.perfectChance)}</b> <span className="text-muted-foreground">· mutation </span>
          <b>{percent(pd.pair.mutationChance)}</b>
        </p>
        <MateA pd={pd} />
        <AlertsA pd={pd} />
      </div>
    </article>
  );
}

/** Messages quand il n'y a pas de couple (point 11). */
type EmptyKind = "femelle" | "mâle" | "stat";
const EMPTY_TEXT: Record<EmptyKind, { prod: string; title: string; counts: string; missing: string }> = {
  femelle: { prod: "Il faut au moins une femelle et un mâle disponibles pour proposer un couple.", title: "Aucun couple possible", counts: "0 femelle · 4 mâles", missing: "Il manque une femelle." },
  mâle: { prod: "Il faut au moins une femelle et un mâle disponibles pour proposer un couple.", title: "Aucun couple possible", counts: "4 femelles · 0 mâle", missing: "Il manque un mâle." },
  stat: { prod: "Choisis au moins une stat.", title: "Aucune stat choisie", counts: "0 stat sur 6", missing: "Coche au moins une stat à améliorer." },
};
const EMPTY_KINDS: EmptyKind[] = ["femelle", "mâle", "stat"];

/* ------------------------------------------------------------------ mise en page de la page de choix */

type Key = "Actuel" | "A" | "B" | "C";
interface Opt {
  key: Key;
  title: string;
  note?: string;
  node: ReactNode;
}
interface Feedback {
  choice?: Key;
  note?: string;
}
const Fb = createContext<{ data: Record<number, Feedback>; set(n: number, f: Feedback): void }>({ data: {}, set() {} });

function Point({ n, title, ask, options, cols = "xl:grid-cols-4" }: { n: number; title: string; ask: string; options: Opt[]; cols?: string }) {
  const { data, set } = useContext(Fb);
  const f = data[n] ?? {};
  return (
    <section id={`point-${n}`} aria-labelledby={`titre-${n}`} className="scroll-mt-16 border-t-2 border-primary pt-4">
      <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="text-3xl leading-none font-semibold text-primary [font-stretch:62%]">{n}</span>
        <h2 id={`titre-${n}`} className="text-2xl leading-tight font-semibold [font-stretch:65%]">{title}</h2>
      </div>
      <p className="mb-4 max-w-3xl text-sm text-muted-foreground">{ask}</p>
      <fieldset className={cn("grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2", cols)}>
        <legend className="sr-only">Mon choix pour le point {n}</legend>
        {options.map((o) => {
          const on = f.choice === o.key;
          return (
            <div key={o.key} className={cn("@container flex min-w-0 flex-col border", on ? "border-primary shadow-[inset_0_0_0_1px_var(--primary)]" : "border-border")}>
              <label className="flex cursor-pointer items-start gap-2 border-b border-border bg-panel-2 px-3 py-2 text-sm">
                <input type="radio" name={`choix-${n}`} checked={on} onChange={() => set(n, { ...f, choice: o.key })} className="mt-1 size-4 accent-primary" />
                <span>
                  <b className="font-semibold">{o.key === "Actuel" ? "Actuel" : `${o.key} · ${o.title}`}</b>
                  {o.key === "Actuel" && <span className="text-muted-foreground"> : {o.title}</span>}
                  {o.note && <span className="block text-xs text-muted-foreground">{o.note}</span>}
                </span>
              </label>
              <div className="min-w-0 flex-1 space-y-3 p-3">{o.node}</div>
            </div>
          );
        })}
      </fieldset>
      <label className="mt-3 block max-w-3xl text-sm">
        <span className="mb-1 block text-muted-foreground">Ce que je veux améliorer</span>
        <textarea
          rows={2}
          value={f.note ?? ""}
          onChange={(e) => set(n, { ...f, note: e.target.value })}
          className="w-full border border-input bg-background px-3 py-2 text-base placeholder:text-muted-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none sm:text-sm"
        />
      </label>
    </section>
  );
}

/** Un couple dans son contexte, avec une légende discrète. */
const Cap = ({ pd, children }: { pd: PairData; children: ReactNode }) => (
  <div className="space-y-1">
    <p className="text-xs text-muted-foreground">
      Couple {pd.rank} : {pd.mother.name} × {pd.father.name}
    </p>
    {children}
  </div>
);

/* ------------------------------------------------------------------ les points */

function Points() {
  const x = useX();
  const [p1, p2, p3] = x.pairs;
  const two = [p1!, p2!];
  const three = [p1!, p2!, p3!];
  const capPair = x.pairOf("exemple-Ronce", "exemple-Basalte", false);
  const bothPair = x.pairOf("exemple-Brume", "exemple-Tarn", true);
  const females = x.line.filter((c) => c.sex === "female").length;
  const males = x.line.length - females;

  return (
    <>
      <Point
        n={1}
        title="En-tête et résumé"
        ask="Ce qu'on voit en arrivant : le retour à la Bibliothèque, l'espèce, combien de dinos servent au plan. Faut-il donner le meilleur couple dès l'en-tête ?"
        options={[
          {
            key: "Actuel",
            title: "titre étroit et phrase",
            node: (
              <div className="space-y-1">
                <Button type="button" variant="ghost" size="sm" className="-ml-2">
                  <ArrowLeft className="size-4" aria-hidden /> Bibliothèque
                </Button>
                <div className="text-4xl leading-none font-semibold [font-stretch:62%]">Plan d'élevage : {x.label}</div>
                <p className="mt-1.5 text-muted-foreground">
                  {females} femelles et {males} mâles disponibles (non stérilisés)
                </p>
              </div>
            ),
          },
          {
            key: "A",
            title: "Panneau à bandeau",
            note: "Comme les espèces de la Bibliothèque.",
            node: (
              <section className={cn("bg-card", PANEL_CUT)}>
                <Head className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h3 className="mr-auto text-2xl leading-tight font-semibold [font-stretch:65%]">Plan d'élevage : {x.label}</h3>
                  <Button type="button" size="sm" variant="outline">
                    <ArrowLeft aria-hidden /> Bibliothèque
                  </Button>
                </Head>
                <p className="px-3 py-3 text-sm text-muted-foreground">
                  <b className="text-foreground">{x.pairs.length} couples</b> retenus sur {females * males} possibles ({females} femelles × {males} mâles, non stérilisés)
                </p>
              </section>
            ),
          },
          {
            key: "B",
            title: "Titre étroit et compteurs",
            note: "Même tête que la page Bibliothèque.",
            node: (
              <div className="space-y-3">
                <div>
                  <a href="#point-1" className="text-sm text-muted-foreground underline-offset-3 hover:text-foreground hover:underline">
                    Bibliothèque / {x.label}
                  </a>
                  <h3 className="text-4xl leading-none font-semibold [font-stretch:62%]">Plan d'élevage</h3>
                </div>
                <dl className="flex gap-x-6">
                  {[["Femelles", females], ["Mâles", males], ["Couples possibles", females * males]].map(([t, v]) => (
                    <div key={t}>
                      <dt className="text-xs text-muted-foreground">{t}</dt>
                      <dd className="text-xl leading-tight font-semibold [font-stretch:75%]">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ),
          },
          {
            key: "C",
            title: "La réponse en tête",
            note: "Le meilleur couple et son niveau avant tout réglage.",
            node: (
              <div className="space-y-2">
                <p className="flex flex-wrap items-center gap-1.5 text-gold">
                  <StarIcon className="size-4" /> Meilleur couple :{" "}
                  <span className="font-semibold text-foreground">{p1!.mother.name} ♀ × {p1!.father.name} ♂</span>
                  <span className="font-semibold tabular-nums">niveau {p1!.level.best}</span>
                </p>
                <h3 className="text-2xl leading-tight font-semibold [font-stretch:65%]">Plan d'élevage : {x.label}</h3>
                <p className="text-sm text-muted-foreground">
                  {females} femelles et {males} mâles non stérilisés · <a href="#point-1" className="underline underline-offset-3">Bibliothèque</a>
                </p>
              </div>
            ),
          },
        ]}
      />

      <Point
        n={2}
        title="Interrupteur « Sans mutations »"
        ask="D-29 : activé, une stat mutée ne compte plus et le plan vise le meilleur dino sans aucune mutation. Les quatre versions commandent le même réglage : essaie-en une, les couples plus bas changent."
        options={[
          {
            key: "Actuel",
            title: "bouton à bascule et phrase",
            node: (
              <div className="space-y-1">
                <Button type="button" size="sm" variant={x.clean ? "default" : "outline"} aria-pressed={x.clean} onClick={() => x.setClean(!x.clean)}>
                  Sans mutations
                </Button>
                <p className="text-sm text-muted-foreground">
                  {x.clean ? "Les stats mutées ne comptent pas : le plan vise le meilleur dino sans aucune mutation." : "Active-le pour viser le meilleur dino sans aucune mutation."}
                </p>
              </div>
            ),
          },
          {
            key: "A",
            title: "Interrupteur à deux états",
            node: (
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={x.clean}
                  aria-labelledby="sw-a"
                  onClick={() => x.setClean(!x.clean)}
                  className={cn("mt-0.5 flex h-5 w-10 shrink-0 items-center border px-0.5 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none", x.clean ? "justify-end border-primary bg-primary/20" : "justify-start border-input")}
                >
                  <span className={cn("block size-3.5", x.clean ? "bg-primary" : "bg-muted-foreground")} />
                </button>
                <div>
                  <p id="sw-a" className="text-sm font-semibold">Sans mutations : {x.clean ? "activé" : "désactivé"}</p>
                  <p className="text-sm text-muted-foreground">{x.clean ? "Seules les stats sans mutation comptent." : "Les stats mutées comptent comme les autres."}</p>
                </div>
              </div>
            ),
          },
          {
            key: "B",
            title: "Deux positions côte à côte",
            note: "Les deux modes sont toujours visibles.",
            node: (
              <div className="space-y-1.5">
                <div className="inline-flex border border-input" role="group" aria-label="Mutations">
                  {([[false, "Avec mutations"], [true, "Sans mutations"]] as const).map(([v, t]) => (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={x.clean === v}
                      onClick={() => x.setClean(v)}
                      className={cn("px-3 py-1.5 text-sm focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none", x.clean === v ? "bg-primary/15 font-semibold text-primary shadow-[inset_0_-2px_0_var(--primary)]" : "text-muted-foreground hover:bg-accent hover:text-foreground")}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <p className="text-sm text-muted-foreground">{x.clean ? "Cible : le meilleur dino sans aucune mutation." : "Cible : les meilleures valeurs, mutées ou non."}</p>
              </div>
            ),
          },
          {
            key: "C",
            title: "Case à cocher avec l'effet chiffré",
            note: "Dit combien de stats changent avant de cliquer.",
            node: (
              <label className="flex cursor-pointer items-start gap-2 text-sm">
                <input type="checkbox" checked={x.clean} onChange={(e) => x.setClean(e.target.checked)} className="mt-1 size-4 accent-primary" />
                <span>
                  <b>Ignorer les stats mutées</b>
                  <span className="block text-muted-foreground">
                    {x.mutatedCount.stats} stats mutées chez {x.mutatedCount.dinos} dinos sur {x.line.length} {x.clean ? "ne comptent pas." : "compteraient pour zéro."}
                  </span>
                </span>
              </label>
            ),
          },
        ]}
      />

      <Point
        n={3}
        title="Choix des stats à améliorer"
        ask="Les stats décochées sortent du calcul. Même réglage partagé entre les versions."
        options={[
          {
            key: "Actuel",
            title: "boutons pleins ou en contour",
            node: (
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Stats à améliorer</legend>
                <div className="flex flex-wrap gap-2">
                  {x.allStats.map((s) => {
                    const on = !x.excluded.has(s);
                    return (
                      <Button key={s} type="button" size="sm" variant={on ? "default" : "outline"} aria-pressed={on} onClick={() => x.toggleStat(s)}>
                        {STAT_NAMES_FR[s]}
                      </Button>
                    );
                  })}
                </div>
              </fieldset>
            ),
          },
          {
            key: "A",
            title: "Cases à cocher compactes",
            node: (
              <fieldset className="space-y-2">
                <legend className="mb-1 text-sm font-medium">Stats à améliorer <span className="font-normal text-muted-foreground">({x.stats.length} sur {x.allStats.length})</span></legend>
                <div className="flex flex-wrap gap-1.5">
                  {x.allStats.map((s) => (
                    <label key={s} title={STAT_NAMES_FR[s]} className={cn("flex cursor-pointer items-center gap-1.5 border px-2 py-1 text-sm", x.excluded.has(s) ? "border-border text-muted-foreground" : "border-primary/60")}>
                      <input type="checkbox" checked={!x.excluded.has(s)} onChange={() => x.toggleStat(s)} className="size-4 accent-primary" />
                      {STAT_SHORT_NAMES_FR[s]}
                    </label>
                  ))}
                </div>
              </fieldset>
            ),
          },
          {
            key: "B",
            title: "En-têtes de colonne cliquables",
            note: "Avec la meilleure valeur de la lignée sous chaque stat.",
            node: (
              <table className="w-full text-center text-sm">
                <caption className="sr-only">Stats à améliorer : un clic sur l'en-tête coche ou décoche la stat</caption>
                <thead>
                  <tr>
                    {x.allStats.map((s) => (
                      <th key={s} className="p-0 font-normal">
                        <button
                          type="button"
                          aria-pressed={!x.excluded.has(s)}
                          title={STAT_NAMES_FR[s]}
                          onClick={() => x.toggleStat(s)}
                          className={cn("w-full border-b-2 px-0.5 py-1.5 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none", x.excluded.has(s) ? "border-border text-muted-foreground line-through hover:bg-accent" : "border-primary font-semibold text-primary hover:bg-primary/10")}
                        >
                          {STAT_SHORT_NAMES_FR[s]}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    {x.allStats.map((s) => (
                      <td key={s} className={cn("py-1 tabular-nums", x.excluded.has(s) && "text-muted-foreground")}>{x.lineBest[s]}</td>
                    ))}
                  </tr>
                </tbody>
                <tfoot>
                  <tr><td colSpan={x.allStats.length} className="pt-1 text-left text-xs text-muted-foreground">meilleure valeur de la lignée</td></tr>
                </tfoot>
              </table>
            ),
          },
          {
            key: "C",
            title: "Liste avec noms complets",
            note: "Plus lisible, plus haute. « Tout » et « Rien ».",
            node: (
              <fieldset className="space-y-2">
                <legend className="sr-only">Stats à améliorer</legend>
                <div className="flex gap-3 text-sm">
                  <button type="button" className="text-primary underline underline-offset-3" onClick={() => x.setExcluded(new Set())}>Tout</button>
                  <button type="button" className="text-primary underline underline-offset-3" onClick={() => x.setExcluded(new Set(x.allStats))}>Rien</button>
                </div>
                <div className="grid grid-cols-1 gap-x-4 gap-y-1 @xs:grid-cols-2">
                  {x.allStats.map((s) => (
                    <label key={s} className="flex cursor-pointer items-center gap-2 text-sm">
                      <input type="checkbox" checked={!x.excluded.has(s)} onChange={() => x.toggleStat(s)} className="size-4 accent-primary" />
                      {STAT_NAMES_FR[s]}
                    </label>
                  ))}
                </div>
              </fieldset>
            ),
          },
        ]}
      />

      <Point
        n={4}
        title="Carte d'un couple"
        ask="Le point le plus lourd : la forme de chaque couple. Les trois propositions montrent les mêmes données ; les points suivants règlent les détails (score, valeurs, probabilités, bouton, alertes)."
        cols="xl:grid-cols-2"
        options={[
          { key: "Actuel", title: "panneau à bandeau, texte et cases teintées", node: <>{two.map((pd) => <PairActual key={pd.rank} pd={pd} />)}</> },
          { key: "A", title: "Panneau à coins coupés", note: "Bandeau cyan, valeurs en cases, une ligne de chiffres.", node: <>{two.map((pd) => <PairA key={pd.rank} pd={pd} />)}</> },
          { key: "B", title: "Une ligne de tableau serré", note: "Tout le plan se lit d'un coup, comme la Bibliothèque.", node: <PairsB list={three} /> },
          { key: "C", title: "Mère et père face à face", note: "Chaque stat : qui donne quoi, et ce qui est transmis.", node: <>{two.map((pd) => <PairC key={pd.rank} pd={pd} />)}</> },
        ]}
      />

      <Point
        n={5}
        title="Rang et score du couple"
        ask="Le score en pourcentage ne dit pas grand-chose à l'œil. Que mettre à côté du rang ?"
        options={[
          {
            key: "Actuel",
            title: "rang gris et badge « Score »",
            node: (
              <>
                {three.map((pd) => (
                  <p key={pd.rank} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-semibold">
                    <span className="text-muted-foreground">#{pd.rank}</span>
                    <span><Nm c={pd.mother} /> ♀ × ♂ <Nm c={pd.father} /></span>
                    <Badge variant="secondary" className="ml-auto">Score {percent(pd.pair.score, 0)}</Badge>
                  </p>
                ))}
              </>
            ),
          },
          {
            key: "A",
            title: "Rang en grand, score discret",
            node: (
              <>
                {three.map((pd) => (
                  <p key={pd.rank} className="flex items-baseline gap-x-3">
                    <span className="w-6 text-3xl leading-none font-semibold text-primary [font-stretch:62%]">{pd.rank}</span>
                    <span className="min-w-0 font-semibold"><Names pd={pd} /></span>
                    <span className="ml-auto text-sm whitespace-nowrap text-muted-foreground">{percent(pd.pair.score, 0)}</span>
                  </p>
                ))}
              </>
            ),
          },
          {
            key: "B",
            title: "Nombre de meilleures stats",
            note: "« 3/6 » à la place du pourcentage, comme l'étoile de la Bibliothèque.",
            node: (
              <>
                {three.map((pd) => (
                  <p key={pd.rank} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-muted-foreground">#{pd.rank}</span>
                    <span className="font-semibold"><Names pd={pd} /></span>
                    <span className="ml-auto inline-flex items-center gap-0.5 text-xs font-semibold text-gold" title={`score ${percent(pd.pair.score, 0)}`}>
                      {pd.rank === 1 && <StarIcon />}
                      {pd.pair.topStats.length}/{pd.env.stats.length}
                      <span className="sr-only"> meilleures stats de la lignée</span>
                    </span>
                  </p>
                ))}
              </>
            ),
          },
          {
            key: "C",
            title: "Pas de score, une phrase",
            note: "L'ordre suffit, la raison est écrite.",
            node: (
              <>
                {three.map((pd) => (
                  <div key={pd.rank}>
                    <p className="font-semibold"><span className="mr-2 text-muted-foreground">{pd.rank}.</span><Names pd={pd} /></p>
                    <p className="text-sm text-muted-foreground">
                      Réunit {pd.pair.topStats.length} des {pd.env.stats.length} meilleures valeurs de la lignée.
                    </p>
                  </div>
                ))}
              </>
            ),
          },
        ]}
      />

      <Point
        n={6}
        title="Valeurs transmissibles"
        ask="Ce que le couple peut transmettre, stat par stat. Les tons suivent la Bibliothèque (D-28) : vert si la valeur est la meilleure de la lignée sans mutation, ambre si elle vient d'une mutation."
        options={[
          { key: "Actuel", title: "cases teintées, vert ou ambre (D-28)", node: <>{two.map((pd) => <Cap key={pd.rank} pd={pd}><ValuesActual pd={pd} /></Cap>)}</> },
          { key: "A", title: "Case teintée", note: "Vert ou ambre selon l'origine de la valeur.", node: <>{two.map((pd) => <Cap key={pd.rank} pd={pd}><ValuesA pd={pd} /></Cap>)}</> },
          { key: "B", title: "Valeur et parent d'origine", note: "♀, ♂ ou les deux ; chiffre vert ou ambre pour les meilleures.", node: <>{two.map((pd) => <Cap key={pd.rank} pd={pd}><ValuesB pd={pd} /></Cap>)}</> },
          { key: "C", title: "Valeur et écart à la lignée", note: "« max » ou −3 par rapport à la meilleure valeur.", node: <>{two.map((pd) => <Cap key={pd.rank} pd={pd}><ValuesC pd={pd} /></Cap>)}</> },
        ]}
      />

      <Point
        n={7}
        title="Niveau du bébé et probabilités"
        ask="EF-13 : le niveau du bébé qui hérite de toutes les meilleures stats, la chance d'y arriver, la chance de mutation."
        options={[
          { key: "Actuel", title: "deux phrases", node: <>{two.map((pd) => <Cap key={pd.rank} pd={pd}><BabyActual pd={pd} /></Cap>)}</> },
          { key: "A", title: "Quatre chiffres", note: "Libellé au-dessus, chiffre en étroit.", node: <>{two.map((pd) => <Cap key={pd.rank} pd={pd}><BabyA pd={pd} /></Cap>)}</> },
          { key: "B", title: "Phrases en « 1 sur N »", note: "Les pourcentages deviennent des fréquences.", node: <>{two.map((pd) => <Cap key={pd.rank} pd={pd}><BabyB pd={pd} /></Cap>)}</> },
          { key: "C", title: "Règle du niveau", note: "Fourchette du bébé sur l'échelle du bébé idéal de la lignée.", node: <>{two.map((pd) => <Cap key={pd.rank} pd={pd}><BabyC pd={pd} /></Cap>)}</> },
        ]}
      />

      <Point
        n={8}
        title="Bouton « Accoupler »"
        ask="D-34 : un clic lance trois minuteurs (accouplement, naissance, maturation). Ici rien n'est lancé, un message le dit."
        options={[
          { key: "Actuel", title: "bouton en contour, long libellé", node: <>{two.map((pd) => <Cap key={pd.rank} pd={pd}><MateActual pd={pd} /></Cap>)}</> },
          { key: "A", title: "Bouton court et durées à côté", note: "Durées du serveur officiel.", node: <>{two.map((pd) => <Cap key={pd.rank} pd={pd}><MateA pd={pd} /></Cap>)}</> },
          { key: "B", title: "Icône seule dans la ligne", note: "Pour le tableau serré ; détail au survol.", node: <>{two.map((pd) => <Cap key={pd.rank} pd={pd}><span className="flex items-center gap-3 text-sm"><span className="font-semibold"><Names pd={pd} /></span><span className="ml-auto"><MateB pd={pd} /></span></span></Cap>)}</> },
          { key: "C", title: "Deux temps avec confirmation", note: "Dit ce qui va démarrer avant de le lancer.", node: <>{two.map((pd) => <Cap key={pd.rank} pd={pd}><MateC pd={pd} /></Cap>)}</> },
        ]}
      />

      <Point
        n={9}
        title="Alerte : parent à 20 mutations"
        ask="Un parent qui a atteint 20 mutations ne transmet plus de nouvelle mutation (sa chance de mutation baisse). Exemple : Ronce, 12 côté mère et 8 côté père."
        options={[
          {
            key: "Actuel",
            title: "phrase rouge sous la carte",
            node: (
              <div className="space-y-2">
                <p className="font-semibold"><Names pd={capPair} /></p>
                <AlertsActual pd={capPair} />
              </div>
            ),
          },
          {
            key: "A",
            title: "Bandeau à liseré rouge",
            note: "Dit combien de mutations, phrase courte.",
            node: (
              <div className="space-y-2">
                <p className="font-semibold"><Names pd={capPair} /></p>
                <AlertsA pd={capPair} />
              </div>
            ),
          },
          {
            key: "B",
            title: "Pastille sur le nom du parent",
            note: "Pas de phrase : « 20/20 » à côté du nom, explication au survol.",
            node: (
              <p className="font-semibold">
                {capPair.mother.name}<CapTag pd={capPair} c={capPair.mother} /> <span className="text-muted-foreground">♀ ×</span> {capPair.father.name}<CapTag pd={capPair} c={capPair.father} />{" "}
                <span className="text-muted-foreground">♂</span>
              </p>
            ),
          },
          {
            key: "C",
            title: "Dans la ligne de la probabilité",
            note: "L'alerte explique le chiffre de mutation.",
            node: (
              <div className="space-y-1 text-sm">
                <p className="font-semibold"><Names pd={capPair} /></p>
                <p className="text-muted-foreground">
                  Mutation : <span className="text-foreground">{percent(capPair.pair.mutationChance)}</span>{" "}
                  <span className="text-destructive">
                    <TriangleAlert className="mr-1 inline size-3.5 align-[-2px]" aria-hidden />
                    seul {capPair.father.name} peut encore muter, {capPair.mother.name} est à {MUTATION_LIMIT} sur {MUTATION_LIMIT}
                  </span>
                </p>
              </div>
            ),
          },
        ]}
      />

      <Point
        n={10}
        title="Alerte : deux parents mutés sur la même stat"
        ask="Mode « Sans mutations » : si les deux parents ont muté le poids, aucun bébé propre n'est possible sur cette stat. Exemple : Brume × Tarn, mode activé pour cet exemple."
        options={[
          {
            key: "Actuel",
            title: "phrase ambre sous la carte",
            node: (
              <div className="space-y-2">
                <p className="font-semibold"><Names pd={bothPair} /></p>
                <ValuesActual pd={bothPair} />
                <AlertsActual pd={bothPair} />
              </div>
            ),
          },
          {
            key: "A",
            title: "La case de la stat est marquée",
            note: "Case en pointillé, valeur remplacée par un tiret, phrase courte dessous.",
            node: (
              <div className="space-y-2">
                <p className="font-semibold"><Names pd={bothPair} /></p>
                <ValuesA pd={bothPair} flag />
                <AlertsA pd={bothPair} />
              </div>
            ),
          },
          {
            key: "B",
            title: "Étiquette au-dessus des valeurs",
            note: "Nom de la stat en ambre, sans phrase.",
            node: (
              <div className="space-y-2">
                <p className="font-semibold"><Names pd={bothPair} /></p>
                <p className="flex flex-wrap gap-1.5">
                  {bothPair.mutatedOnly.map((s) => (
                    <span key={s} className="border border-mut px-1.5 py-0.5 text-xs font-semibold text-mut">{STAT_NAMES_FR[s]} : mutée des deux côtés</span>
                  ))}
                </p>
                <ValuesA pd={bothPair} />
              </div>
            ),
          },
          {
            key: "C",
            title: "Dans la phrase du niveau",
            note: "L'alerte devient une réserve sur le niveau annoncé.",
            node: (
              <div className="space-y-2">
                <p className="font-semibold"><Names pd={bothPair} /></p>
                <ValuesA pd={bothPair} />
                <p className="text-sm">
                  Niveau <b>{bothPair.level.best}</b> en comptant le {bothPair.mutatedOnly.map((s) => STAT_NAMES_FR[s]?.toLowerCase()).join(", ")} muté.
                  <span className="text-mut"> Sans lui, aucun bébé propre sur cette stat.</span>
                </p>
              </div>
            ),
          },
        ]}
      />

      <Point
        n={11}
        title="États vides"
        ask="Aucune femelle, aucun mâle, aucune stat cochée. Chaque proposition montre les trois cas, du haut vers le bas."
        options={[
          {
            key: "Actuel",
            title: "phrase centrée",
            node: <>{EMPTY_KINDS.map((k) => <p key={k} className="py-6 text-center text-muted-foreground">{EMPTY_TEXT[k].prod}</p>)}</>,
          },
          {
            key: "A",
            title: "Panneau vide avec le compte",
            note: "Dit ce qu'on a, et propose l'ajout.",
            node: (
              <>
                {EMPTY_KINDS.map((k) => (
                  <section key={k} className={cn("bg-card", PANEL_CUT)}>
                    <Head><h3 className="text-lg leading-tight font-semibold [font-stretch:75%]">{EMPTY_TEXT[k].title}</h3></Head>
                    <div className="space-y-2 px-3 py-3 text-sm">
                      <p className="text-muted-foreground">{EMPTY_TEXT[k].counts}</p>
                      <p>{EMPTY_TEXT[k].missing}</p>
                      {k !== "stat" && <Button type="button" size="sm" variant="outline">Ajouter un{k === "femelle" ? "e femelle" : " mâle"}</Button>}
                    </div>
                  </section>
                ))}
              </>
            ),
          },
          {
            key: "B",
            title: "Ligne vide dans le tableau",
            note: "Le plan garde sa forme, la case manquante est en rouge.",
            node: (
              <>
                {EMPTY_KINDS.map((k) => (
                  <div key={k} className="border-y border-border py-2 text-sm">
                    <p className="flex flex-wrap gap-x-3 text-muted-foreground">
                      <span>Meilleurs couples</span>
                      <span className="ml-auto">
                        {k === "stat" ? <span className="text-destructive">0 stat</span> : EMPTY_TEXT[k].counts.split(" · ").map((t, i) => (
                          <span key={t}>{i > 0 && " · "}<span className={cn(t.startsWith("0 ") && "font-semibold text-destructive")}>{t}</span></span>
                        ))}
                      </span>
                    </p>
                    <p className="mt-1">–</p>
                  </div>
                ))}
              </>
            ),
          },
          {
            key: "C",
            title: "Une ligne, le manque en gras",
            node: (
              <>
                {EMPTY_KINDS.map((k) => (
                  <p key={k} className="border-l-2 border-primary py-1 pl-3 text-sm">
                    <b>{EMPTY_TEXT[k].missing}</b>
                    <span className="text-muted-foreground"> {k === "stat" ? "" : k === "femelle" ? "4 mâles disponibles." : "4 femelles disponibles."}</span>
                  </p>
                ))}
              </>
            ),
          },
        ]}
      />

      <MobilePoint />
    </>
  );
}

/** Point 12 : les cartes de couple dans une largeur de téléphone (375 px), en requêtes de conteneur. */
function MobilePoint() {
  const x = useX();
  const two = [x.pairs[0]!, x.pairs[1]!];
  const phone = (key: Key, title: string, note: string | undefined, node: ReactNode) => ({ key, title, note, node });
  return (
    <Point
      n={12}
      title="Rendu mobile, 375 px"
      ask="Les mêmes cartes que le point 4, dans une colonne de téléphone (343 px de contenu). Le tableau serré défile sur le côté, le nom du couple reste fixé à gauche."
      cols="min-[1500px]:grid-cols-4 lg:grid-cols-2"
      options={[
        phone("Actuel", "panneau à bandeau", undefined, <div className="mx-auto w-full max-w-[343px] space-y-4">{two.map((pd) => <PairActual key={pd.rank} pd={pd} />)}</div>),
        phone("A", "Panneau à coins coupés", undefined, <div className="mx-auto w-full max-w-[343px] space-y-4">{two.map((pd) => <PairA key={pd.rank} pd={pd} />)}</div>),
        phone("B", "Ligne de tableau serré", "Défile sur le côté.", <div className="mx-auto w-full max-w-[343px]"><PairsB list={two} /></div>),
        phone("C", "Mère et père face à face", undefined, <div className="mx-auto w-full max-w-[343px] space-y-4">{two.map((pd) => <PairC key={pd.rank} pd={pd} />)}</div>),
      ]}
    />
  );
}

/* ================================================================== autres pages (points 13 et suivants) */

/** Les données des autres pages : celles du joueur connecté, sinon un exemple affiché comme tel. */
interface Demo {
  real: boolean;
  speciesData: SpeciesData;
  tribe: TribeDetail;
  creatures: Creature[];
  /** créature de la fiche */
  creature: Creature;
  timers: TimerItem[];
  now: number;
}
const DemoCtx = createContext<Demo | null>(null);
const useDemo = () => useContext(DemoCtx)!;

const DAY = 86_400_000;

/** Un petit de Cendre et Basalte, pour la fiche d'exemple (mutation sur la mêlée côté père). */
function exampleChild(): Creature {
  const c = rex("Cendre-Basalte", "female", [38, 27, 24, 29, 28, 33], [0, 0, 0, 0, 0, 2], 0, 1);
  return { ...c, kind: "bred", imprintingBonus: 1, tamingEffectiveness: null, motherId: "exemple-Cendre", fatherId: "exemple-Basalte" };
}

/** Valeurs affichées en jeu d'après les niveaux (les créatures d'exemple n'en ont pas). */
function withValues(c: Creature, species: PreparedSpecies | undefined): Creature {
  if (!species || c.statValues.some((v) => v > 0)) return c;
  const statValues = c.statValues.map((_, s) =>
    species.usesStat(s)
      ? calculateStatValue(
          species,
          s,
          { wild: (c.levelsWild[s] ?? 0) + (c.levelsMutated[s] ?? 0), dom: c.levelsDom[s] ?? 0 },
          { tamed: c.kind !== "wild", tamingEffectiveness: c.tamingEffectiveness ?? 1, imprintingBonus: c.imprintingBonus },
        )
      : 0,
  );
  return { ...c, statValues };
}

function exampleTribe(now: number): TribeDetail {
  const joined = (d: number) => new Date(now - d * DAY).toISOString();
  return {
    id: "exemple",
    name: "Tribu d'exemple",
    isOwner: true,
    settings: OFFICIAL_SERVER_SETTINGS,
    server: null,
    levelsFingerprint: null,
    members: [
      { userId: "exemple-1", displayName: "Toi (exemple)", avatarUrl: null, isOwner: true, joinedAt: joined(40) },
      { userId: "exemple-2", displayName: "Membre 2 (exemple)", avatarUrl: null, isOwner: false, joinedAt: joined(12) },
      { userId: "exemple-3", displayName: "Membre 3 (exemple)", avatarUrl: null, isOwner: false, joinedAt: joined(2) },
    ],
    invite: { code: "EXEMPLE", expiresAt: new Date(now + 5 * DAY).toISOString() },
    creatureCount: EXAMPLE.length + 1,
  };
}

function exampleTimers(now: number, times: BreedingTimes | null): TimerItem[] {
  const t = times ?? { birth: { kind: "egg" as const, seconds: 17_999 }, maturation: 175_438, matingCooldown: [18_000, 172_800] as [number, number], cuddleInterval: 28_800 };
  const mk = (id: string, kind: TimerKind, name: string, startOffset: number, duration: number, cuddle: number | null): TimerItem => ({
    id, speciesId: SPECIES_ID, kind, name, cuddleInterval: cuddle, createdBy: "Toi (exemple)",
    startsAt: new Date(now + startOffset * 1000).toISOString(), endsAt: new Date(now + (startOffset + duration) * 1000).toISOString(),
  });
  return [
    mk("ex-1", "birth", "Cendre × Basalte", -t.birth.seconds * 0.4, t.birth.seconds, null),
    mk("ex-2", "maturation", "Bébé Brume × Orage", -t.maturation * 0.3, t.maturation, t.cuddleInterval),
    mk("ex-3", "mating", "Cendre (accouplement)", -t.matingCooldown[1] - 600, t.matingCooldown[1], null),
    mk("ex-4", "maturation", "Bébé Cendre × Basalte", t.birth.seconds * 0.6, t.maturation, t.cuddleInterval),
  ];
}

const TIMER_LABELS: Record<TimerKind, string> = { birth: "Naissance", maturation: "Maturation", mating: "Accouplement" };
const at = (ms: number) => new Date(ms).toLocaleString("fr-FR", { weekday: "short", hour: "2-digit", minute: "2-digit" });
const SEX_SIGN = { male: "♂", female: "♀", unknown: "" } as const;
const KIND_FR = { wild: "Sauvage", tamed: "Apprivoisé", bred: "Élevé" } as const;
const statValue = (v: number, s: number) =>
  isPercentageStat(s) ? `${(v * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %` : v.toLocaleString("fr-FR", { maximumFractionDigits: 1 });

/** Un panneau du jeu en miniature : coins coupés, bandeau à filet cyan. */
function Box({ title, right, children, tone, className }: { title?: ReactNode; right?: ReactNode; children?: ReactNode; tone?: "danger"; className?: string }) {
  return (
    <div className={cn("min-w-0 bg-card", PANEL_CUT, className)}>
      {title && (
        <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 border-b-2 bg-panel-2 px-3 py-2", tone === "danger" ? "border-destructive" : "border-primary")}>
          <p className="mr-auto min-w-0 text-lg leading-tight font-semibold break-words [font-stretch:65%]">{title}</p>
          {right}
        </div>
      )}
      {children !== undefined && <div className="space-y-2 px-3 py-3 text-sm">{children}</div>}
    </div>
  );
}

/** Les compteurs de la Bibliothèque. */
function Readouts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="flex flex-wrap border bg-card">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0 border-l px-3 py-1.5 first:border-l-0">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="truncate text-lg leading-tight font-semibold [font-stretch:75%]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Un bloc de maquette (disposition) : son nom et sa place. */
const Zone = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn("grid min-h-12 place-items-center border border-dashed border-input bg-panel-2/50 p-2 text-center text-xs text-muted-foreground", className)}>{children}</div>
);

const FakeInput = ({ value, placeholder, className }: { value?: string; placeholder?: string; className?: string }) => (
  <span className={cn("flex h-9 min-w-0 items-center border border-input px-3 text-sm", value ? "" : "text-muted-foreground", className)}>
    <span className="truncate">{value || placeholder}</span>
  </span>
);

const Lbl = ({ children }: { children: ReactNode }) => <span className="block text-xs text-muted-foreground">{children}</span>;

/** Titre de groupe : la page de production concernée. */
function Group({ id, title, route, children }: { id: string; title: string; route: string; children: ReactNode }) {
  return (
    <div id={id} className="scroll-mt-16 space-y-10">
      <div className="border-b-2 border-gold pb-2">
        <p className="text-sm text-gold">{route}</p>
        <h2 className="text-5xl leading-none font-semibold [font-stretch:58%]">{title}</h2>
      </div>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ fiche d'un dino (13 à 17) */

function FichePoints() {
  const d = useDemo();
  const c = d.creature;
  const option = d.speciesData.byId(c.speciesId);
  const species = d.speciesData.prepared(c.speciesId, d.tribe.settings.multipliers);
  const label = option?.label ?? c.speciesId;
  const info = useMemo(
    () => creatureMutations(c, d.creatures, (id) => d.speciesData.prepared(id, d.tribe.settings.multipliers)),
    [c, d.creatures, d.speciesData, d.tribe.settings.multipliers],
  );
  const stats = STAT_DISPLAY_ORDER.filter((s) => species?.usesStat(s) && (c.statValues[s] ?? 0) > 0);
  const line = useMemo(() => {
    const same = d.creatures.filter((x) => x.speciesId === c.speciesId);
    return species ? analyseLine(species, same, libraryMutations(d.creatures, (id) => d.speciesData.prepared(id, d.tribe.settings.multipliers))) : undefined;
  }, [species, d.creatures, c.speciesId, d.speciesData, d.tribe.settings.multipliers]);
  const lineBest = (s: number) => Math.max(0, ...d.creatures.filter((x) => x.speciesId === c.speciesId).map((x) => wildPoints(x, s)));
  const colorById = useMemo(() => new Map(d.speciesData.colors.map((x) => [x.id, x])), [d.speciesData.colors]);
  const regions = regionColors(c.colors, option?.raw.colorRegions, colorById);
  const knownColors = c.colors.some((x) => x > 0);
  const meta = `${label} · ${SEX_LABELS[c.sex]} · niveau ${c.level} · ${KIND_FR[c.kind]}`;
  const extra =
    c.kind === "bred"
      ? `imprégnation ${percent(c.imprintingBonus)}`
      : c.tamingEffectiveness !== null
        ? `efficacité ${percent(c.tamingEffectiveness)}`
        : null;
  const name = c.name.trim() || "Sans nom";
  const total = info.mother + info.father;
  const rows = pedigreeGenerations(buildPedigree(c, d.creatures, 5), 5);
  const node = (n: (typeof rows)[number][number], fallback = "Inconnu") =>
    n?.creature ? `${SEX_SIGN[n.creature.sex]} ${n.creature.name.trim() || "Sans nom"} · niv. ${n.creature.level}` : n?.name ? `${n.name} (absent)` : fallback;

  return (
    <Group id="fiche" title="Fiche d'un dino" route={`/creature/${c.id}`}>
      <Point
        n={13}
        title="En-tête de la fiche"
        ask="Ce qu'on lit en arrivant sur un dino : son nom (renommable), son espèce, son niveau, son origine. Les chiffres doivent-ils sortir de la phrase ?"
        options={[
          {
            key: "Actuel",
            title: "titre étroit et phrase",
            node: (
              <div className="space-y-1">
                <p className="text-4xl leading-none font-semibold break-words [font-stretch:62%]">{name}</p>
                <p className="text-muted-foreground">
                  {meta}
                  {extra && ` (${extra})`}
                </p>
                <Button type="button" size="sm" className="mt-2">Plan d'élevage de la lignée</Button>
              </div>
            ),
          },
          {
            key: "A",
            title: "Rendu du dino à côté du nom",
            note: "Le dessin colorié (D-27) monte en tête, en vignette.",
            node: (
              <div className="flex gap-3">
                {knownColors && option ? (
                  <ArkCreatureImage speciesName={option.raw.name} regions={regions} className="w-24 shrink-0" />
                ) : (
                  <Zone className="w-24 shrink-0">rendu (couleurs inconnues)</Zone>
                )}
                <div className="min-w-0 space-y-1">
                  <p className="text-sm text-muted-foreground">{label}</p>
                  <p className="text-3xl leading-none font-semibold break-words [font-stretch:62%]">{name}</p>
                  <p className="text-sm">
                    {SEX_SIGN[c.sex]} niveau {c.level} · {KIND_FR[c.kind]}
                  </p>
                </div>
              </div>
            ),
          },
          {
            key: "B",
            title: "Titre et compteurs",
            note: "Comme la tête de la Bibliothèque.",
            node: (
              <div className="space-y-2">
                <p className="text-4xl leading-none font-semibold break-words [font-stretch:62%]">{name}</p>
                <p className="text-sm text-muted-foreground">
                  {label} · {SEX_LABELS[c.sex]}
                </p>
                <Readouts
                  items={[
                    ["Niveau", c.level],
                    ["Origine", KIND_FR[c.kind]],
                    ["Mutations", `${info.mother} ♀ · ${info.father} ♂`],
                    ...(extra ? ([[c.kind === "bred" ? "Imprégnation" : "Efficacité", extra.split(" ").slice(1).join(" ")]] as [string, string][]) : []),
                  ]}
                />
              </div>
            ),
          },
          {
            key: "C",
            title: "Bandeau d'inventaire",
            note: "Une ligne d'état au-dessus du nom, actions à droite.",
            node: (
              <Box title={name} right={<Button type="button" size="xs" variant="outline">Renommer</Button>}>
                <p className="flex flex-wrap gap-x-3 text-sm">
                  <span>{label}</span>
                  <span>{SEX_SIGN[c.sex]} niv. {c.level}</span>
                  <span className="text-muted-foreground">{KIND_FR[c.kind]}{extra && `, ${extra}`}</span>
                </p>
                <Button type="button" size="sm">Plan d'élevage</Button>
              </Box>
            ),
          },
        ]}
      />

      <Point
        n={14}
        title="Stats du dino"
        ask="Valeur en jeu, points sauvages, mutations, points domestiques. Le tableau doit-il dire si ce dino porte la meilleure valeur de sa lignée ?"
        options={[
          {
            key: "Actuel",
            title: "tableau à cinq colonnes",
            node: (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Stat</TableHead>
                    <TableHead className="text-right">Valeur</TableHead>
                    <TableHead className="text-right">Sauv.</TableHead>
                    <TableHead className="text-right">Mut.</TableHead>
                    <TableHead className="text-right">Dom.</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.map((s) => (
                    <TableRow key={s}>
                      <TableCell>{STAT_NAMES_FR[s]}</TableCell>
                      <TableCell className="text-right">{statValue(c.statValues[s] ?? 0, s)}</TableCell>
                      <TableCell className="text-right">{(c.levelsWild[s] ?? 0) < 0 ? "?" : c.levelsWild[s]}</TableCell>
                      <TableCell className={cn("text-right", stackLabel(info, s) && "font-semibold text-mut")}>{stackLabel(info, s) || 0}</TableCell>
                      <TableCell className="text-right">{Math.max(0, c.levelsDom[s] ?? 0)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ),
          },
          {
            key: "A",
            title: "Barres de niveau du jeu",
            note: "La barre compare aux meilleurs points de la lignée.",
            node: (
              <ul className="space-y-2">
                {stats.map((s) => {
                  const p = wildPoints(c, s);
                  const best = lineBest(s);
                  return (
                    <li key={s} className="space-y-0.5">
                      <div className="flex items-baseline gap-2 text-sm">
                        <span className="mr-auto">{STAT_NAMES_FR[s]}</span>
                        <span className="font-semibold">{statValue(c.statValues[s] ?? 0, s)}</span>
                        <span className={cn("w-16 text-right text-xs", stackLabel(info, s) ? "text-mut" : "text-muted-foreground")}>
                          {p} pts{stackLabel(info, s) && ` ${stackLabel(info, s)}`}
                        </span>
                      </div>
                      <Gauge value={best ? p / best : 0} />
                    </li>
                  );
                })}
              </ul>
            ),
          },
          {
            key: "B",
            title: "Cases de l'inventaire",
            note: "Une case par stat, la valeur en grand.",
            node: (
              <ul className="grid grid-cols-2 gap-2 @md:grid-cols-3">
                {stats.map((s) => (
                  <li key={s} className={cn("border bg-panel-2/40 p-2", PANEL_CUT)}>
                    <p className="text-xs text-muted-foreground">{STAT_NAMES_FR[s]}</p>
                    <p className="text-xl font-semibold [font-stretch:75%]">{statValue(c.statValues[s] ?? 0, s)}</p>
                    <p className="text-xs">
                      {Math.max(0, c.levelsWild[s] ?? 0)} sauv. · {Math.max(0, c.levelsDom[s] ?? 0)} dom.
                      {stackLabel(info, s) && <span className="text-mut"> · {stackLabel(info, s)}</span>}
                    </p>
                  </li>
                ))}
              </ul>
            ),
          },
          {
            key: "C",
            title: "Tableau et meilleure de la lignée",
            note: "Case teintée comme la Bibliothèque (D-28), colonne « Meilleur ».",
            node: (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Stat</TableHead>
                    <TableHead className="text-right">Valeur</TableHead>
                    <TableHead className="text-right">Points</TableHead>
                    <TableHead className="text-right">Meilleur</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.map((s) => {
                    const mark = line?.markOf(c, s);
                    return (
                      <TableRow key={s}>
                        <TableCell>{STAT_NAMES_FR[s]}</TableCell>
                        <TableCell className="text-right">{statValue(c.statValues[s] ?? 0, s)}</TableCell>
                        <TableCell
                          className={cn(
                            "text-right",
                            mark === "clean" && "bg-clean/15 font-semibold text-clean",
                            mark === "mutated" && "bg-mut/15 font-semibold text-mut",
                          )}
                        >
                          {wildPoints(c, s)}
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground">{lineBest(s)}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            ),
          },
        ]}
      />

      <Point
        n={15}
        title="Compteurs de mutations"
        ask="EF-15 : côté mère, côté père, alerte à 20. Les compteurs se corrigent à la main (les exports d'ASA restent souvent à 0)."
        options={[
          {
            key: "Actuel",
            title: "champ et jauge par côté",
            node: (
              <div className="space-y-3">
                {[["Côté mère", info.mother], ["Côté père", info.father]].map(([l, v]) => (
                  <div key={l as string} className="space-y-1">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      {l}
                      <FakeInput value={String(v)} className="w-16 justify-end" />
                    </div>
                    <Gauge value={(v as number) / MUTATION_LIMIT} tone={(v as number) >= MUTATION_LIMIT ? "danger" : "primary"} />
                  </div>
                ))}
                <p className="text-sm text-muted-foreground">Total {total} : encore {Math.max(0, MUTATION_LIMIT - total)} avant la limite.</p>
              </div>
            ),
          },
          {
            key: "A",
            title: "Deux compteurs « n / 20 »",
            note: "Lecture d'abord, crayon pour corriger.",
            node: (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  {[["Côté mère", info.mother], ["Côté père", info.father]].map(([l, v]) => (
                    <div key={l as string} className={cn("border p-2", PANEL_CUT)}>
                      <p className="text-xs text-muted-foreground">{l}</p>
                      <p className={cn("text-3xl font-semibold [font-stretch:75%]", (v as number) >= MUTATION_LIMIT && "text-destructive")}>
                        {v}
                        <span className="text-base text-muted-foreground"> / {MUTATION_LIMIT}</span>
                      </p>
                    </div>
                  ))}
                </div>
                <Button type="button" size="xs" variant="outline">Corriger</Button>
              </div>
            ),
          },
          {
            key: "B",
            title: "Jauge à 20 crans",
            note: "Chaque cran est une mutation ; rouge à la limite.",
            node: (
              <div className="space-y-3">
                {[["Côté mère", info.mother], ["Côté père", info.father]].map(([l, v]) => (
                  <div key={l as string} className="space-y-1">
                    <p className="flex justify-between text-sm">
                      {l} <b>{v}</b>
                    </p>
                    <div className="grid grid-cols-20 gap-0.5" aria-hidden>
                      {Array.from({ length: MUTATION_LIMIT }, (_, i) => (
                        <span key={i} className={cn("h-3", i < (v as number) ? ((v as number) >= MUTATION_LIMIT ? "bg-destructive" : "bg-mut") : "bg-panel-2")} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ),
          },
          {
            key: "C",
            title: "Une ligne, sans panneau",
            note: "Dans l'en-tête de la fiche ; la correction se déplie.",
            node: (
              <div className="space-y-2 text-sm">
                <p>
                  Mutations : <b>{info.mother}</b> côté mère · <b>{info.father}</b> côté père ·{" "}
                  <span className="text-muted-foreground">encore {Math.max(0, MUTATION_LIMIT - total)} avant {MUTATION_LIMIT}</span>
                </p>
                <p className="text-primary underline underline-offset-2">Corriger les compteurs</p>
              </div>
            ),
          },
        ]}
      />

      <Point
        n={16}
        title="Disposition de la fiche"
        ask="Où vont les stats, les couleurs, les mutations, les parents et l'arbre. Schémas : chaque bloc est un panneau."
        options={[
          {
            key: "Actuel",
            title: "deux colonnes, arbre en bas",
            node: (
              <div className="grid grid-cols-2 gap-1.5">
                <Zone className="row-span-4">Stats</Zone>
                <Zone>Couleurs</Zone>
                <Zone>Niveaux à vérifier</Zone>
                <Zone>Mutations</Zone>
                <Zone>Parents</Zone>
                <Zone className="col-span-2">Arbre généalogique</Zone>
              </div>
            ),
          },
          {
            key: "A",
            title: "Onglets",
            note: "Stats ouvertes ; le reste à un clic.",
            node: (
              <div className="space-y-1.5">
                <div className="flex gap-1 text-xs">
                  {["Stats", "Couleurs", "Parents et arbre", "Mutations"].map((t, i) => (
                    <span key={t} className={cn("border-b-2 px-2 py-1", i === 0 ? "border-primary text-primary" : "border-transparent text-muted-foreground")}>{t}</span>
                  ))}
                </div>
                <Zone className="min-h-28">Stats</Zone>
              </div>
            ),
          },
          {
            key: "B",
            title: "Colonne d'identité à gauche",
            note: "Rendu, couleurs et mutations fixés à gauche ; stats, parents et arbre défilent.",
            node: (
              <div className="grid grid-cols-[2fr_3fr] gap-1.5">
                <div className="space-y-1.5">
                  <Zone className="min-h-20">Rendu et couleurs</Zone>
                  <Zone>Mutations</Zone>
                </div>
                <div className="space-y-1.5">
                  <Zone className="min-h-16">Stats</Zone>
                  <Zone>Parents</Zone>
                  <Zone>Arbre</Zone>
                </div>
              </div>
            ),
          },
          {
            key: "C",
            title: "Une colonne, dans l'ordre d'usage",
            note: "Stats, mutations, parents, arbre, couleurs. Même ordre sur téléphone.",
            node: (
              <div className="space-y-1.5">
                {["Stats", "Mutations", "Parents", "Arbre généalogique", "Couleurs"].map((z) => (
                  <Zone key={z}>{z}</Zone>
                ))}
              </div>
            ),
          },
        ]}
      />

      <Point
        n={17}
        title="Arbre généalogique"
        ask="EF-14 : cinq générations. Sur téléphone, les cinq colonnes défilent sur le côté. Vraies données de la fiche ci-dessus."
        cols="lg:grid-cols-2"
        options={[
          { key: "Actuel", title: "cinq colonnes", node: <PedigreeTree creature={c} creatures={d.creatures} /> },
          {
            key: "A",
            title: "Liste en retrait",
            note: "Lisible au lecteur d'écran et sur téléphone, sans défilement.",
            node: (
              <ul className="space-y-1 text-sm">
                <li className="font-semibold">{name}</li>
                {[0, 1].map((p) => (
                  <li key={p} className="border-l pl-3">
                    <span className="text-muted-foreground">{p ? "Père" : "Mère"} : </span>
                    {node(rows[1]?.[p] ?? null)}
                    <ul className="mt-1 space-y-1">
                      {[0, 1].map((g) => (
                        <li key={g} className="border-l pl-3 text-muted-foreground">
                          {g ? "Grand-père" : "Grand-mère"} : {node(rows[2]?.[p * 2 + g] ?? null)}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            ),
          },
          {
            key: "B",
            title: "Parents et grands-parents, le reste sur demande",
            note: "Six cases ; « Voir 5 générations » ouvre l'arbre complet.",
            node: (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  {[0, 1].map((p) => (
                    <div key={p} className="space-y-1">
                      <p className={cn("border border-primary/60 px-2 py-1 text-xs break-words", PANEL_CUT)}>{node(rows[1]?.[p] ?? null)}</p>
                      <div className="grid grid-cols-2 gap-1">
                        {[0, 1].map((g) => (
                          <p key={g} className="truncate border px-1.5 py-0.5 text-xs text-muted-foreground">{node(rows[2]?.[p * 2 + g] ?? null)}</p>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <Button type="button" size="xs" variant="outline">Voir 5 générations</Button>
              </div>
            ),
          },
          {
            key: "C",
            title: "Arbre vertical",
            note: "Une génération par ligne, de la créature vers les ancêtres ; les noms passent à la ligne.",
            node: (
              <ol className="space-y-1.5">
                {rows.slice(0, 3).map((row, g) => (
                  <li key={g}>
                    <p className="text-xs text-muted-foreground">{["La créature", "Parents", "Grands-parents"][g]}</p>
                    <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${row.length}, minmax(0, 1fr))` }}>
                      {row.map((n, i) => (
                        <p key={i} className={cn("border px-1.5 py-0.5 text-xs break-words", !n?.creature && "border-dashed text-muted-foreground")}>
                          {node(n)}
                        </p>
                      ))}
                    </div>
                  </li>
                ))}
                <li className="text-xs text-muted-foreground">+ {rows.slice(3).reduce((a, r) => a + r.filter((n) => n?.creature).length, 0)} ancêtres plus anciens</li>
              </ol>
            ),
          },
        ]}
      />
    </Group>
  );
}

/* ------------------------------------------------------------------ minuteurs (18 à 20) */

function TimerStatus({ t, now }: { t: TimerItem; now: number }) {
  const start = Date.parse(t.startsAt);
  const end = Date.parse(t.endsAt);
  if (now >= end) return <>Terminé {at(end)}</>;
  if (now < start) return <>Commence {at(start)}</>;
  return <>Encore {formatDuration((end - now) / 1000)}</>;
}
const progressOf = (t: TimerItem, now: number) =>
  Math.min(1, Math.max(0, (now - Date.parse(t.startsAt)) / (Date.parse(t.endsAt) - Date.parse(t.startsAt))));

function MinuteursPoints() {
  const d = useDemo();
  const label = (t: TimerItem) => d.speciesData.byId(t.speciesId)?.label ?? t.speciesId;
  const list = d.timers.slice(0, 4);
  const running = list.filter((t) => Date.parse(t.endsAt) > d.now);
  const done = list.filter((t) => Date.parse(t.endsAt) <= d.now);
  const species = d.speciesData.byId(list[0]?.speciesId ?? SPECIES_ID)?.label ?? "Rex";
  const card = (t: TimerItem, extra?: ReactNode) => {
    const finished = Date.parse(t.endsAt) <= d.now;
    return (
      <Box key={t.id} className={cn(finished && "opacity-70")}>
        <p className="text-lg leading-tight font-semibold break-words [font-stretch:75%]">{t.name || label(t)}</p>
        <p className="text-muted-foreground">
          {TIMER_LABELS[t.kind]} · {label(t)}
        </p>
        <p className={cn("text-2xl font-semibold [font-stretch:75%]", finished && "text-primary")}>
          <TimerStatus t={t} now={d.now} />
        </p>
        <Gauge value={progressOf(t, d.now)} />
        {extra}
      </Box>
    );
  };
  const spanStart = Math.min(...list.map((t) => Date.parse(t.startsAt)));
  const spanEnd = Math.max(...list.map((t) => Date.parse(t.endsAt)));
  const x = (ms: number) => `${((ms - spanStart) / Math.max(1, spanEnd - spanStart)) * 100}%`;

  return (
    <Group id="minuteurs" title="Minuteurs" route="/minuteurs">
      <Point
        n={18}
        title="Lancer un minuteur"
        ask="Espèce, étape, nom, temps déjà écoulé. Le formulaire est aujourd'hui toujours ouvert en haut de la page."
        options={[
          {
            key: "Actuel",
            title: "panneau à quatre champs",
            node: (
              <Box title="Nouveau minuteur">
                <div className="grid gap-2 @md:grid-cols-2">
                  <div><Lbl>Espèce</Lbl><FakeInput value={species} /></div>
                  <div><Lbl>Étape</Lbl><FakeInput value="Incubation (œuf)" /></div>
                  <div><Lbl>Nom (facultatif)</Lbl><FakeInput placeholder="Œuf de Rex n°3" /></div>
                  <div><Lbl>Déjà écoulé (minutes)</Lbl><FakeInput placeholder="0" /></div>
                </div>
                <Button type="button" size="sm">Lancer le minuteur</Button>
              </Box>
            ),
          },
          {
            key: "A",
            title: "Une phrase",
            note: "Comme « Apprivoiser un Rex de niveau 150 ».",
            node: (
              <p className="flex flex-wrap items-center gap-1.5 text-lg leading-loose">
                Lancer <FakeInput value="l'incubation" className="inline-flex w-auto" /> d'un <FakeInput value={species} className="inline-flex w-auto" /> commencée il y a{" "}
                <FakeInput value="0" className="inline-flex w-12" /> min
                <Button type="button" size="sm">Lancer</Button>
              </p>
            ),
          },
          {
            key: "B",
            title: "Trois boutons d'étape",
            note: "L'étape d'abord, l'espèce retenue ; un bouton par étape lance.",
            node: (
              <div className="space-y-2">
                <div><Lbl>Espèce</Lbl><FakeInput value={species} /></div>
                <div className="grid grid-cols-3 gap-1.5">
                  {["Incubation", "Maturation", "Accouplement"].map((k) => (
                    <Button key={k} type="button" variant="outline" className="h-auto flex-col gap-0 py-2 whitespace-normal">
                      <span>{k}</span>
                      <span className="text-xs text-muted-foreground">lancer</span>
                    </Button>
                  ))}
                </div>
              </div>
            ),
          },
          {
            key: "C",
            title: "Replié derrière un bouton",
            note: "La liste passe en premier ; « Nouveau minuteur » ouvre le formulaire.",
            node: (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm text-muted-foreground">{running.length} en cours</p>
                  <Button type="button" size="sm">+ Nouveau minuteur</Button>
                </div>
                <Zone>liste des minuteurs</Zone>
              </div>
            ),
          },
        ]}
      />

      <Point
        n={19}
        title="Liste des minuteurs"
        ask="Ce qu'on regarde pendant la partie : combien de temps reste, la fin, les câlins d'imprégnation."
        cols="lg:grid-cols-2"
        options={[
          { key: "Actuel", title: "panneaux sur deux colonnes", node: <div className="grid gap-2 @lg:grid-cols-2">{list.map((t) => card(t))}</div> },
          {
            key: "A",
            title: "Tableau serré",
            note: "Une ligne par minuteur, triée par fin.",
            node: (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nom</TableHead>
                      <TableHead>Étape</TableHead>
                      <TableHead className="text-right">Reste</TableHead>
                      <TableHead className="text-right">Fin</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[...list].sort((a, b) => Date.parse(a.endsAt) - Date.parse(b.endsAt)).map((t) => (
                      <TableRow key={t.id}>
                        <TableCell className="max-w-40 truncate font-medium">{t.name || label(t)}</TableCell>
                        <TableCell>{TIMER_LABELS[t.kind]}</TableCell>
                        <TableCell className="text-right">
                          {Date.parse(t.endsAt) <= d.now ? <span className="text-primary">terminé</span> : formatDuration((Date.parse(t.endsAt) - d.now) / 1000)}
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground">{at(Date.parse(t.endsAt))}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ),
          },
          {
            key: "B",
            title: "Groupés par étape",
            note: "Naissances, bébés, femelles : trois colonnes.",
            node: (
              <div className="grid gap-2 @lg:grid-cols-3">
                {(["birth", "maturation", "mating"] as TimerKind[]).map((k) => (
                  <div key={k} className="space-y-1.5">
                    <p className="border-b-2 border-primary pb-1 text-sm font-semibold">{TIMER_LABELS[k]}</p>
                    {list.filter((t) => t.kind === k).map((t) => (
                      <div key={t.id} className="space-y-0.5 border p-2 text-sm">
                        <p className="font-medium break-words">{t.name || label(t)}</p>
                        <p className="text-lg font-semibold [font-stretch:75%]"><TimerStatus t={t} now={d.now} /></p>
                        <Gauge value={progressOf(t, d.now)} />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ),
          },
          {
            key: "C",
            title: "Frise",
            note: "Tous les minuteurs sur un même axe de temps ; le trait cyan marque maintenant.",
            node: (
              // labels beside the bars, not inside: a short timer gives a thin bar, its name stays whole
              <ul className="space-y-2.5">
                {list.map((t) => {
                  const finished = Date.parse(t.endsAt) <= d.now;
                  return (
                    <li key={t.id} className="grid gap-1 @md:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] @md:items-center @md:gap-3">
                      <div className="min-w-0 text-xs leading-tight">
                        <p className="font-medium break-words">{t.name || label(t)}</p>
                        <p className="text-muted-foreground">
                          {TIMER_LABELS[t.kind]} · <TimerStatus t={t} now={d.now} />
                        </p>
                      </div>
                      <div className="relative h-3 bg-panel-2">
                        <span
                          className={cn("absolute inset-y-0 border", finished ? "border-border" : "border-primary/60 bg-primary/25")}
                          style={{ left: x(Date.parse(t.startsAt)), width: `calc(${x(Date.parse(t.endsAt))} - ${x(Date.parse(t.startsAt))})` }}
                          aria-hidden
                        />
                        <span className="absolute -inset-y-1 w-px bg-primary" style={{ left: x(d.now) }} aria-hidden />
                      </div>
                    </li>
                  );
                })}
              </ul>
            ),
          },
        ]}
      />

      <Point
        n={20}
        title="Minuteur terminé, liste vide"
        ask="Ce qu'il advient d'un minuteur fini, et ce qu'on lit quand il n'y en a aucun."
        options={[
          {
            key: "Actuel",
            title: "panneau grisé, phrase centrée",
            node: (
              <div className="space-y-2">
                {done[0] ? card(done[0]) : <Zone>aucun minuteur terminé</Zone>}
                <p className="py-2 text-center text-muted-foreground">Aucun minuteur en cours.</p>
              </div>
            ),
          },
          {
            key: "A",
            title: "Rubrique « Terminés » à part",
            note: "Les finis passent dessous, avec « Tout effacer ».",
            node: (
              <div className="space-y-2 text-sm">
                <p className="flex items-center justify-between border-b pb-1">
                  <b>Terminés ({done.length})</b>
                  <Button type="button" size="xs" variant="outline">Tout effacer</Button>
                </p>
                {done.map((t) => (
                  <p key={t.id} className="flex justify-between gap-2 text-muted-foreground">
                    <span className="truncate">{t.name || label(t)}</span> <span>{at(Date.parse(t.endsAt))}</span>
                  </p>
                ))}
                <div className="border border-dashed p-3 text-center">
                  <p>Aucun minuteur en cours.</p>
                  <p className="text-muted-foreground">Le bouton « Accoupler » du plan d'élevage les lance pour toi.</p>
                </div>
              </div>
            ),
          },
          {
            key: "B",
            title: "Étiquette « Terminé » en tête",
            note: "Les finis restent en haut, en vert, jusqu'à ce qu'on les efface.",
            node: (
              <div className="space-y-2">
                {done.map((t) => (
                  <Box key={t.id}>
                    <span className="inline-flex bg-clean px-2 py-0.5 text-xs font-medium text-background uppercase">Terminé</span>
                    <p className="font-semibold break-words">{t.name || label(t)}</p>
                    <Button type="button" size="xs" variant="outline">Effacer</Button>
                  </Box>
                ))}
                <p className="text-center text-muted-foreground">Rien en cours. Lance un minuteur ci-dessus ou depuis le plan d'élevage.</p>
              </div>
            ),
          },
          {
            key: "C",
            title: "Fin annoncée en doré",
            note: "Le chiffre de fin passe en doré, le panneau garde sa place.",
            node: (
              <div className="space-y-2">
                {done.map((t) => (
                  <Box key={t.id}>
                    <p className="font-semibold break-words">{t.name || label(t)}</p>
                    <p className="text-2xl font-semibold text-gold [font-stretch:75%]">Fini {at(Date.parse(t.endsAt))}</p>
                  </Box>
                ))}
                <Zone>liste vide : « Aucun minuteur en cours. »</Zone>
              </div>
            ),
          },
        ]}
      />
    </Group>
  );
}

/* ------------------------------------------------------------------ tribu (21 à 24) */

function TribuPoints() {
  const d = useDemo();
  const t = d.tribe;
  const url = t.invite ? `${typeof window === "undefined" ? "" : window.location.origin}/rejoindre/${t.invite.code}` : null;
  const days = t.invite ? Math.max(0, Math.ceil((Date.parse(t.invite.expiresAt) - d.now) / DAY)) : 0;
  const initials = (n: string) => n.slice(0, 2).toUpperCase();
  const avatar = (m: TribeMember, size = "size-8") => (
    <Avatar className={size}>
      {m.avatarUrl && <AvatarImage src={m.avatarUrl} alt="" />}
      <AvatarFallback>{initials(m.displayName)}</AvatarFallback>
    </Avatar>
  );
  const since = (iso: string) => new Date(iso).toLocaleDateString("fr-FR");
  const server = t.server?.name ?? "Réglages de la tribu";

  return (
    <Group id="tribu" title="Tribu et réglages du serveur" route="/tribu">
      <Point
        n={21}
        title="Disposition de la page Tribu"
        ask="Renommer, inviter, membres, réglages du serveur, zone sensible. Les réglages sont de loin le plus long."
        options={[
          {
            key: "Actuel",
            title: "une colonne, tout ouvert",
            node: (
              <div className="space-y-1.5">
                {["Nom de la tribu", "Inviter des joueurs", "Membres", "Réglages du serveur (long)", "Zone sensible"].map((z, i) => (
                  <Zone key={z} className={cn(i === 3 && "min-h-24")}>{z}</Zone>
                ))}
              </div>
            ),
          },
          {
            key: "A",
            title: "Deux colonnes",
            note: "Membres et invitation à gauche, réglages à droite.",
            node: (
              <div className="grid grid-cols-[2fr_3fr] gap-1.5">
                <div className="space-y-1.5">
                  <Zone>Inviter</Zone>
                  <Zone className="min-h-16">Membres</Zone>
                  <Zone>Zone sensible</Zone>
                </div>
                <Zone className="min-h-32">Réglages du serveur</Zone>
              </div>
            ),
          },
          {
            key: "B",
            title: "Onglets",
            note: "Membres, Serveur, Zone sensible ; le lien d'invitation reste en tête.",
            node: (
              <div className="space-y-1.5">
                <Zone>Lien d'invitation · Copier</Zone>
                <div className="flex gap-1 text-xs">
                  {["Membres", "Serveur", "Zone sensible"].map((x, i) => (
                    <span key={x} className={cn("border-b-2 px-2 py-1", i === 0 ? "border-primary text-primary" : "border-transparent text-muted-foreground")}>{x}</span>
                  ))}
                </div>
                <Zone className="min-h-20">Membres</Zone>
              </div>
            ),
          },
          {
            key: "C",
            title: "Sommaire à gauche",
            note: "Une colonne, et un sommaire fixe pour sauter aux réglages.",
            node: (
              <div className="grid grid-cols-[1fr_3fr] gap-1.5">
                <div className="space-y-1 text-xs text-muted-foreground">
                  {["Inviter", "Membres", "Serveur", "Zone sensible"].map((x, i) => (
                    <p key={x} className={cn("border-l-2 pl-1.5", i === 2 ? "border-primary text-primary" : "border-transparent")}>{x}</p>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <Zone>Inviter</Zone>
                  <Zone>Membres</Zone>
                  <Zone className="min-h-16">Réglages du serveur</Zone>
                </div>
              </div>
            ),
          },
        ]}
      />

      <Point
        n={22}
        title="Membres"
        ask="Qui est dans la tribu, le propriétaire, et pour lui les actions « Donner la propriété » et « Exclure »."
        options={[
          {
            key: "Actuel",
            title: "liste à avatars, menu « … »",
            node: (
              <ul className="divide-y">
                {t.members.map((m) => (
                  <li key={m.userId} className="flex items-center gap-2 py-1.5">
                    {avatar(m)}
                    <div className="min-w-0 flex-1">
                      <p className="font-medium break-words">{m.displayName}</p>
                      <p className="text-xs text-muted-foreground">Depuis le {since(m.joinedAt)}</p>
                    </div>
                    {m.isOwner ? <Badge variant="secondary">Propriétaire</Badge> : t.isOwner && <span className="px-2 text-muted-foreground">…</span>}
                  </li>
                ))}
              </ul>
            ),
          },
          {
            key: "A",
            title: "Tableau serré",
            note: "Rôle et date en colonnes, actions en clair au bout de la ligne.",
            node: (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Membre</TableHead>
                      <TableHead>Rôle</TableHead>
                      <TableHead>Depuis</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {t.members.map((m) => (
                      <TableRow key={m.userId}>
                        <TableCell className="max-w-40 truncate font-medium">{m.displayName}</TableCell>
                        <TableCell>{m.isOwner ? <span className="text-gold">Propriétaire</span> : "Membre"}</TableCell>
                        <TableCell className="text-muted-foreground">{since(m.joinedAt)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ),
          },
          {
            key: "B",
            title: "Cases de joueur",
            note: "Une case par membre, comme la liste de tribu du jeu.",
            node: (
              <ul className="grid grid-cols-2 gap-2 @md:grid-cols-3">
                {t.members.map((m) => (
                  <li key={m.userId} className={cn("flex flex-col items-center gap-1 border p-2 text-center", PANEL_CUT, m.isOwner && "border-gold/60")}>
                    {avatar(m, "size-10")}
                    <p className="w-full truncate text-sm font-medium">{m.displayName}</p>
                    <p className="text-xs text-muted-foreground">{m.isOwner ? "Propriétaire" : `depuis le ${since(m.joinedAt)}`}</p>
                  </li>
                ))}
              </ul>
            ),
          },
          {
            key: "C",
            title: "Rangée de jetons",
            note: "Compact : les avatars en ligne, le détail au survol ou au toucher.",
            node: (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {t.members.map((m) => (
                    <span key={m.userId} className={cn("flex max-w-full items-center gap-1.5 border py-0.5 pr-2 pl-0.5 text-sm", m.isOwner && "border-gold/60")}>
                      {avatar(m, "size-6")}
                      <span className="truncate">{m.displayName}</span>
                    </span>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">{t.members.length} membres · propriétaire en doré</p>
              </div>
            ),
          },
        ]}
      />

      <Point
        n={23}
        title="Lien d'invitation"
        ask="EF-04, EF-25 : copier le lien (valable 7 jours), le régénérer pour le propriétaire."
        options={[
          {
            key: "Actuel",
            title: "champ du lien et « Copier »",
            node: (
              <Box title="Inviter des joueurs">
                <div className="flex gap-2">
                  <FakeInput value={url ?? "lien expiré"} className="flex-1" />
                  <Button type="button" variant="outline" size="sm">Copier</Button>
                </div>
                <p className="text-muted-foreground">Expire dans {days} jours.</p>
                {t.isOwner && <Button type="button" variant="outline" size="xs">Régénérer le lien</Button>}
              </Box>
            ),
          },
          {
            key: "A",
            title: "Un gros bouton",
            note: "Le lien n'est plus affiché : on le copie, on le colle dans Discord.",
            node: (
              <div className="space-y-1.5">
                <Button type="button" className="h-12 w-full text-base">Copier le lien d'invitation</Button>
                <p className="text-sm text-muted-foreground">Valable encore {days} jours · <span className="underline">régénérer</span></p>
              </div>
            ),
          },
          {
            key: "B",
            title: "Code en grand",
            note: "Le code lisible à voix haute, le lien complet en dessous.",
            node: (
              <div className="space-y-1">
                <Lbl>Code d'invitation</Lbl>
                <p className="text-4xl font-semibold tracking-widest text-primary [font-stretch:75%]">{t.invite?.code ?? "—"}</p>
                <p className="truncate text-xs text-muted-foreground">{url}</p>
                <Button type="button" size="sm" variant="outline">Copier le lien</Button>
              </div>
            ),
          },
          {
            key: "C",
            title: "Dans l'en-tête de la page",
            note: "« Inviter » rejoint les actions à côté du nom de la tribu ; plus de panneau.",
            node: (
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-3xl leading-none font-semibold break-words [font-stretch:62%]">{t.name}</p>
                  <p className="text-sm text-muted-foreground">{t.members.length} membres</p>
                </div>
                <Button type="button" size="sm">Inviter (copier le lien)</Button>
              </div>
            ),
          },
        ]}
      />

      <Point
        n={24}
        title="Réglages du serveur"
        ask="EF-05, EF-27, EF-28 : serveur partagé, collage du Game.ini, multiplicateurs, taux d'apprivoisement. Aujourd'hui tout le formulaire est ouvert dans la page."
        options={[
          {
            key: "Actuel",
            title: "formulaire complet ouvert",
            node: (
              <div className="space-y-1.5">
                {["Serveurs partagés (liste)", "Coller le Game.ini", "Niveau max, imprégnation…", "Taux d'apprivoisement", "Tableau des multiplicateurs (12 lignes)"].map((z, i) => (
                  <Zone key={z} className={cn(i === 4 && "min-h-20")}>{z}</Zone>
                ))}
              </div>
            ),
          },
          {
            key: "A",
            title: "Résumé, puis « Modifier »",
            note: "Une ligne dit ce qui s'applique ; le formulaire s'ouvre au besoin.",
            node: (
              <Box title="Serveur" right={<Button type="button" size="xs" variant="outline">Modifier</Button>}>
                <p>
                  <b>{server}</b>
                </p>
                <p className="text-muted-foreground">Niveau sauvage max {t.settings.maxWildLevel} · multiplicateurs {t.server ? "du serveur partagé" : "saisis pour la tribu"}</p>
              </Box>
            ),
          },
          {
            key: "B",
            title: "Page à part",
            note: "/tribu/serveur : la page Tribu garde un lien et le nom du serveur.",
            node: (
              <div className="flex items-center justify-between gap-2 border p-3 text-sm">
                <span>
                  Réglages : <b>{server}</b>
                </span>
                <span className="text-primary">Ouvrir →</span>
              </div>
            ),
          },
          {
            key: "C",
            title: "Trois étapes",
            note: "1 choisir un serveur partagé, 2 sinon coller le Game.ini, 3 vérifier les valeurs.",
            node: (
              <ol className="space-y-1.5 text-sm">
                {["Choisir un serveur partagé", "Ou coller le Game.ini de ton serveur", "Vérifier les valeurs lues"].map((x, i) => (
                  <li key={x} className="flex gap-2 border p-2">
                    <span className="text-xl leading-none font-semibold text-primary [font-stretch:62%]">{i + 1}</span>
                    {x}
                  </li>
                ))}
              </ol>
            ),
          },
        ]}
      />
    </Group>
  );
}

/* ------------------------------------------------------------------ ajout à la main (25, 26) */

function AjoutPoints() {
  const d = useDemo();
  const c = d.creature;
  const option = d.speciesData.byId(c.speciesId);
  const species = d.speciesData.prepared(c.speciesId, d.tribe.settings.multipliers);
  const stats = species
    ? STAT_DISPLAY_ORDER.filter((s) => species.usesStat(s) && (species.displaysStat(s) || s === Stat.Torpidity))
    : [];
  const value = (s: number) => {
    const v = c.statValues[s] ?? 0;
    if (v <= 0) return "";
    return isPercentageStat(s) ? (v * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1 }) : v.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
  };
  const result = (s: number) =>
    (c.levelsWild[s] ?? 0) < 0 ? "—" : `Sauvage ${wildPoints(c, s)}${c.levelsDom[s] ? ` · Domestique ${c.levelsDom[s]}` : ""}`;
  const label = option?.label ?? c.speciesId;
  const name = (s: number) => `${STAT_NAMES_FR[s]}${isPercentageStat(s) ? " (%)" : ""}`;

  return (
    <Group id="ajout" title="Ajouter à la main" route="/bibliotheque/ajouter">
      <Point
        n={25}
        title="Saisie des stats et niveaux trouvés"
        ask={`EF-08 : on recopie les valeurs de l'inventaire, les niveaux s'affichent pendant la frappe. Valeurs de ${c.name.trim() || "Sans nom"} (${label}).`}
        options={[
          {
            key: "Actuel",
            title: "une ligne par stat, résultat à droite",
            node: (
              <div className="space-y-1.5">
                {stats.map((s) => (
                  <div key={s} className="grid grid-cols-[1fr_6rem] items-center gap-x-2 @md:grid-cols-[9rem_6rem_1fr]">
                    <span className="text-sm">{name(s)}</span>
                    <FakeInput value={value(s)} className="justify-end" />
                    <span className="col-span-2 text-xs text-muted-foreground @md:col-span-1">{result(s)}</span>
                  </div>
                ))}
              </div>
            ),
          },
          {
            key: "A",
            title: "Tableau d'inventaire",
            note: "Les niveaux dans leurs propres colonnes, alignés.",
            node: (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Stat</TableHead>
                      <TableHead className="text-right">En jeu</TableHead>
                      <TableHead className="text-right">Sauv.</TableHead>
                      <TableHead className="text-right">Dom.</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stats.map((s) => (
                      <TableRow key={s}>
                        <TableCell>{STAT_NAMES_FR[s]}</TableCell>
                        <TableCell className="p-1"><FakeInput value={value(s)} className="ml-auto h-7 w-24 justify-end" /></TableCell>
                        <TableCell className="text-right">{Math.max(0, wildPoints(c, s))}</TableCell>
                        <TableCell className="text-right">{Math.max(0, c.levelsDom[s] ?? 0)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ),
          },
          {
            key: "B",
            title: "Saisie à gauche, résultat à droite",
            note: "Le résultat reste visible pendant qu'on tape (fixe sur ordinateur).",
            node: (
              <div className="grid gap-2 @md:grid-cols-2">
                <div className="space-y-1">
                  {stats.map((s) => (
                    <div key={s}><Lbl>{name(s)}</Lbl><FakeInput value={value(s)} /></div>
                  ))}
                </div>
                <Box title="Niveaux trouvés">
                  {stats.map((s) => (
                    <p key={s} className="flex justify-between gap-2">
                      <span className="text-muted-foreground">{STAT_SHORT_NAMES_FR[s]}</span> <b>{wildPoints(c, s)}</b>
                    </p>
                  ))}
                </Box>
              </div>
            ),
          },
          {
            key: "C",
            title: "Cases du jeu",
            note: "Une case par stat, champ dedans, niveaux sous le champ.",
            node: (
              <div className="grid grid-cols-2 gap-1.5 @md:grid-cols-3">
                {stats.map((s) => (
                  <div key={s} className={cn("space-y-1 border p-2", PANEL_CUT)}>
                    <Lbl>{name(s)}</Lbl>
                    <FakeInput value={value(s)} className="h-8" />
                    <p className="text-xs text-primary">{result(s)}</p>
                  </div>
                ))}
              </div>
            ),
          },
        ]}
      />

      <Point
        n={26}
        title="Disposition du formulaire"
        ask="Espèce, origine, niveau, puis les stats, puis le nom et le sexe. Depuis le 14/12/2026 la page prend toute la largeur (décision de Dylan) ; reste l'ordre des blocs."
        options={[
          {
            key: "Actuel",
            title: "pleine largeur, stats sur deux colonnes",
            node: (
              <div className="space-y-1.5">
                <div className="grid grid-cols-4 gap-1.5">
                  <Zone className="col-span-2">Espèce</Zone>
                  <Zone>Origine</Zone>
                  <Zone>Niveau</Zone>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <Zone className="min-h-20">Stats (1re moitié)</Zone>
                  <Zone className="min-h-20">Stats (2e moitié)</Zone>
                </div>
                <Zone>Nom · Sexe · Ajouter</Zone>
              </div>
            ),
          },
          {
            key: "A",
            title: "Deux colonnes",
            note: "Identité à gauche, stats à droite.",
            node: (
              <div className="grid grid-cols-2 gap-1.5">
                <div className="space-y-1.5">
                  {["Espèce", "Origine", "Niveau", "Nom · Sexe"].map((z) => (
                    <Zone key={z}>{z}</Zone>
                  ))}
                </div>
                <Zone className="min-h-32">Stats et niveaux</Zone>
              </div>
            ),
          },
          {
            key: "B",
            title: "Une phrase, puis les stats",
            note: "Comme le calculateur d'apprivoisement.",
            node: (
              <div className="space-y-2">
                <p className="flex flex-wrap items-center gap-1.5 text-lg leading-loose">
                  Ajouter un <FakeInput value={label} className="inline-flex w-auto" /> <FakeInput value={KIND_FR[c.kind].toLowerCase()} className="inline-flex w-auto" /> de niveau{" "}
                  <FakeInput value={String(c.level)} className="inline-flex w-16" />
                </p>
                <Zone className="min-h-16">Stats et niveaux</Zone>
              </div>
            ),
          },
          {
            key: "C",
            title: "Trois étapes numérotées",
            note: "1 le dino, 2 ses stats, 3 son nom ; l'étape suivante s'ouvre quand la précédente est remplie.",
            node: (
              <ol className="space-y-1.5">
                {["Le dino : espèce, origine, niveau", "Ses stats", "Son nom et son sexe"].map((x, i) => (
                  <li key={x} className={cn("flex gap-2 border p-2 text-sm", i === 1 && "border-primary")}>
                    <span className="text-xl leading-none font-semibold text-primary [font-stretch:62%]">{i + 1}</span>
                    {x}
                  </li>
                ))}
              </ol>
            ),
          },
        ]}
      />
    </Group>
  );
}

/* ------------------------------------------------------------------ espèces publiques (27 à 29) */

function EspecesPoints() {
  const d = useDemo();
  const sample = useMemo(() => {
    const picks = ["Rex", "Argentavis", "Ankylosaurus", "Baryonyx", "Carnotaurus", "Dodo", "Giganotosaurus", "Pteranodon", "Stegosaurus", "Therizinosaur", "Triceratops", "Wyvern"];
    const found = d.speciesData.catalog.filter((e) => picks.some((p) => e.label.startsWith(p))).slice(0, 12);
    return (found.length >= 6 ? found : d.speciesData.catalog.slice(0, 12)).map(speciesPageData);
  }, [d.speciesData]);
  const rex = sample.find((s) => s.label === "Rex") ?? sample[0]!;
  const b = rex.breeding;
  const rexOption = d.speciesData.byId(rex.id);
  const max = (k: "base" | "perWildLevel") => Math.max(...rex.stats.filter((s) => !s.percent).map((s) => s[k]));
  const byLetter = sample.reduce<Record<string, string[]>>((acc, s) => {
    const l = s.label[0]!.toUpperCase();
    (acc[l] ??= []).push(s.label);
    return acc;
  }, {});

  return (
    <Group id="especes" title="Pages espèces publiques" route="/especes et /especes/rex">
      <Point
        n={27}
        title="Liste des espèces"
        ask={`${d.speciesData.catalog.length} espèces, avec une recherche. Page d'entrée pour Google (O-02). Extrait de 12 espèces.`}
        options={[
          {
            key: "Actuel",
            title: "grille de liens",
            node: (
              <ul className="grid grid-cols-2 gap-1 @lg:grid-cols-3">
                {sample.map((s) => (
                  <li key={s.id} className="border bg-card px-2 py-1.5 text-sm break-words">{s.label}</li>
                ))}
              </ul>
            ),
          },
          {
            key: "A",
            title: "Tableau des temps d'élevage",
            note: "Chaque ligne répond déjà : incubation et maturation.",
            node: (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Espèce</TableHead>
                      <TableHead className="text-right">Naissance</TableHead>
                      <TableHead className="text-right">Maturation</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sample.map((s) => (
                      <TableRow key={s.id}>
                        <TableCell className="text-primary">{s.label}</TableCell>
                        <TableCell className="text-right">{s.breeding ? formatPageDuration(s.breeding.birth.seconds) : "—"}</TableCell>
                        <TableCell className="text-right">{s.breeding ? formatPageDuration(s.breeding.maturation) : "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ),
          },
          {
            key: "B",
            title: "Index alphabétique",
            note: "Lettres en repère, noms en colonnes serrées.",
            node: (
              <div className="space-y-2">
                <p className="flex flex-wrap gap-1 text-xs text-primary">{Object.keys(byLetter).map((l) => <span key={l} className="border px-1.5">{l}</span>)}</p>
                {Object.entries(byLetter).map(([l, names]) => (
                  <div key={l} className="grid grid-cols-[1.5rem_1fr] gap-2">
                    <span className="text-2xl leading-none font-semibold text-gold [font-stretch:62%]">{l}</span>
                    <p className="text-sm">{names.join(" · ")}</p>
                  </div>
                ))}
              </div>
            ),
          },
          {
            key: "C",
            title: "Vignettes",
            note: "Le dessin de chaque espèce (images d'ARK hébergées, D-27) ; 181 images chargées au défilement.",
            node: (
              <ul className="grid grid-cols-3 gap-1.5 @lg:grid-cols-4">
                {sample.slice(0, 8).map((s) => (
                  <li key={s.id} className={cn("border bg-card p-1 text-center text-xs", PANEL_CUT)}>
                    <TamingCreature name={d.speciesData.byId(s.id)?.raw.name ?? s.label} className="mx-auto aspect-square w-full" />
                    <span className="block truncate">{s.label}</span>
                  </li>
                ))}
              </ul>
            ),
          },
        ]}
      />

      <Point
        n={28}
        title={`En-tête d'une fiche espèce (${rex.label})`}
        ask="Ce que la page dit d'abord ; c'est aussi ce que Google montre."
        options={[
          {
            key: "Actuel",
            title: "titre, phrase, deux boutons",
            node: (
              <div className="space-y-2">
                <p className="text-4xl leading-none font-semibold [font-stretch:62%]">{rex.label}</p>
                <p className="text-muted-foreground">Stats et élevage dans ARK Survival Ascended{rex.origin && ` · ${rex.origin}`}</p>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" size="sm">Ajouter à mon élevage</Button>
                  <Button type="button" size="sm" variant="outline">Plan d'élevage</Button>
                </div>
              </div>
            ),
          },
          {
            key: "A",
            title: "Avec le dessin de l'espèce",
            note: "Image à droite, comme le calculateur d'apprivoisement.",
            node: (
              <div className="grid grid-cols-[1fr_6rem] items-center gap-2">
                <div className="min-w-0 space-y-1">
                  <p className="text-4xl leading-none font-semibold [font-stretch:62%]">{rex.label}</p>
                  <p className="text-sm text-muted-foreground">Stats et élevage dans ARK Survival Ascended</p>
                  <Button type="button" size="sm">Ajouter à mon élevage</Button>
                </div>
                <TamingCreature name={rexOption?.raw.name ?? rex.label} className="w-24" />
              </div>
            ),
          },
          {
            key: "B",
            title: "Titre et compteurs d'élevage",
            note: "Les temps sortent en tête, comme les compteurs de la Bibliothèque.",
            node: (
              <div className="space-y-2">
                <p className="text-4xl leading-none font-semibold [font-stretch:62%]">{rex.label}</p>
                {b && (
                  <Readouts
                    items={[
                      [b.birth.kind === "egg" ? "Incubation" : "Gestation", formatPageDuration(b.birth.seconds)],
                      ["Maturation", formatPageDuration(b.maturation)],
                      ["Accouplement", formatPageDuration(b.matingCooldown[0])],
                    ]}
                  />
                )}
              </div>
            ),
          },
          {
            key: "C",
            title: "Une phrase-réponse",
            note: "La réponse à la recherche écrite en clair, sous le titre.",
            node: (
              <div className="space-y-2">
                <p className="text-4xl leading-none font-semibold [font-stretch:62%]">{rex.label}</p>
                {b && (
                  <p className="text-lg">
                    {b.birth.kind === "egg" ? "L'œuf éclot en" : "La gestation dure"} <b>{formatPageDuration(b.birth.seconds)}</b>, le bébé est adulte en{" "}
                    <b>{formatPageDuration(b.maturation)}</b> (taux officiels).
                  </p>
                )}
              </div>
            ),
          },
        ]}
      />

      <Point
        n={29}
        title="Stats de base d'une espèce"
        ask="Niveau 1, gain par niveau sauvage, gain par niveau domestique. Sur téléphone, le tableau à 4 colonnes est serré."
        options={[
          {
            key: "Actuel",
            title: "tableau à quatre colonnes",
            node: (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Stat</TableHead>
                    <TableHead className="text-right">Niv. 1</TableHead>
                    <TableHead className="text-right">/ sauv.</TableHead>
                    <TableHead className="text-right">/ dom.</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rex.stats.map((s) => (
                    <TableRow key={s.stat}>
                      <TableCell>{s.name}</TableCell>
                      <TableCell className="text-right">{formatStat(s.base, s.percent)}</TableCell>
                      <TableCell className="text-right">{s.perWildLevel > 0 ? `+${formatStat(s.perWildLevel, s.percent)}` : "—"}</TableCell>
                      <TableCell className="text-right">{s.perDomLevel > 0 ? `+${formatStat(s.perDomLevel, s.percent)}` : "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ),
          },
          {
            key: "A",
            title: "Barres de niveau",
            note: "La barre compare le gain sauvage entre stats (hors pourcentages).",
            node: (
              <ul className="space-y-1.5">
                {rex.stats.filter((s) => !s.percent).map((s) => (
                  <li key={s.stat} className="space-y-0.5 text-sm">
                    <p className="flex justify-between gap-2">
                      <span>{s.name}</span>
                      <span>
                        {formatStat(s.base, s.percent)} <span className="text-muted-foreground">+{formatStat(s.perWildLevel, s.percent)}</span>
                      </span>
                    </p>
                    <Gauge value={s.perWildLevel / max("perWildLevel")} />
                  </li>
                ))}
              </ul>
            ),
          },
          {
            key: "B",
            title: "Cases par stat",
            note: "Trois chiffres empilés par case ; deux cases par ligne sur téléphone.",
            node: (
              <ul className="grid grid-cols-2 gap-1.5 @md:grid-cols-3">
                {rex.stats.map((s) => (
                  <li key={s.stat} className={cn("border p-2 text-xs", PANEL_CUT)}>
                    <p className="text-muted-foreground">{s.name}</p>
                    <p className="text-lg font-semibold [font-stretch:75%]">{formatStat(s.base, s.percent)}</p>
                    <p>+{formatStat(s.perWildLevel, s.percent)} sauv. · {s.perDomLevel > 0 ? `+${formatStat(s.perDomLevel, s.percent)}` : "—"} dom.</p>
                  </li>
                ))}
              </ul>
            ),
          },
          {
            key: "C",
            title: "Deux tableaux",
            note: "« Sauvage » et « Apprivoisé » séparés : deux colonnes chacun, lisibles sur téléphone.",
            node: (
              <div className="grid gap-2 @md:grid-cols-2">
                {(["perWildLevel", "perDomLevel"] as const).map((k) => (
                  <div key={k}>
                    <p className="border-b-2 border-primary pb-0.5 text-sm font-semibold">{k === "perWildLevel" ? "Par niveau sauvage" : "Par niveau domestique"}</p>
                    {rex.stats.map((s) => (
                      <p key={s.stat} className="flex justify-between border-b py-0.5 text-sm">
                        <span>{s.name}</span>
                        <span>{s[k] > 0 ? `+${formatStat(s[k], s.percent)}` : "—"}</span>
                      </p>
                    ))}
                  </div>
                ))}
              </div>
            ),
          },
        ]}
      />
    </Group>
  );
}

/* ------------------------------------------------------------------ accueil (30 à 32) */

const HOME_FEATURES = [
  ["Ajoute tes dinos en 30 secondes", "Glisse tes fichiers d'export du jeu, ou saisis les valeurs affichées en jeu."],
  ["Les meilleurs couples, tout de suite", "Le plan d'élevage classe les 5 couples qui font progresser ta lignée."],
  ["Une bibliothèque pour toute la tribu", "Chaque membre voit les mêmes créatures, sur téléphone comme sur PC."],
  ["Généalogie et mutations", "Arbre sur 5 générations et compteurs de mutations côté mère et côté père."],
] as const;

function AccueilPoints() {
  const d = useDemo();
  const x = useX();
  const pd = x.pairs[0];
  return (
    <Group id="accueil" title="Accueil" route="/">
      <Point
        n={30}
        title="Premier écran"
        ask="L'accueil a aujourd'hui le schéma que ANTI_IA.md bannit : titre centré, un bouton, puis des cartes de fonctionnalités. Trois autres entrées."
        options={[
          {
            key: "Actuel",
            title: "titre centré et bouton",
            node: (
              <div className="space-y-2 py-3 text-center">
                <p className="text-4xl leading-none font-semibold [font-stretch:62%]">L'élevage ARK, sans prise de tête</p>
                <p className="text-sm text-muted-foreground">Sache en quelques secondes quel couple accoupler pour faire progresser ta lignée…</p>
                <Button type="button" size="sm">Commencer</Button>
              </div>
            ),
          },
          {
            key: "A",
            title: "Le produit en vitrine",
            note: "Texte à gauche, et à droite un vrai couple du plan d'élevage calculé par le site.",
            node: (
              <div className="grid gap-3 @lg:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-4xl leading-none font-semibold [font-stretch:62%]">Quel couple accoupler ce soir ?</p>
                  <p className="text-sm text-muted-foreground">Importe tes exports, la tribu voit la même bibliothèque.</p>
                  <Button type="button" size="sm">Se connecter avec Discord</Button>
                </div>
                {pd && (
                  <Box title={<>#1 {pd.mother.name} ♀ × ♂ {pd.father.name}</>} right={<Badge variant="secondary">Score {percent(pd.pair.score, 0)}</Badge>}>
                    <p>Bébé avec toutes les meilleures stats : niveau {pd.level.best}</p>
                    <p className="text-xs text-gold">Rex d'exemple</p>
                  </Box>
                )}
              </div>
            ),
          },
          {
            key: "B",
            title: "Trois portes numérotées",
            note: "Les trois usages, chacun avec son chiffre réel.",
            node: (
              <div className="grid gap-2 @lg:grid-cols-3">
                {[
                  ["01", "Bibliothèque", "Tes dinos et ceux de ta tribu"],
                  ["02", "Apprivoiser", `${d.speciesData.catalog.length} espèces, sans compte`],
                  ["03", "Espèces", "Stats et temps d'élevage"],
                ].map(([n, t, s]) => (
                  <div key={n} className={cn("border bg-card p-3", PANEL_CUT)}>
                    <p className="text-3xl leading-none font-semibold text-primary [font-stretch:62%]">{n}</p>
                    <p className="text-lg font-semibold">{t}</p>
                    <p className="text-xs text-muted-foreground">{s}</p>
                  </div>
                ))}
              </div>
            ),
          },
          {
            key: "C",
            title: "L'outil d'abord",
            note: "L'accueil ouvre sur la recherche d'espèce (publique) ; la connexion passe en second.",
            node: (
              <div className="space-y-2">
                <p className="text-3xl leading-none font-semibold [font-stretch:62%]">Quelle créature ?</p>
                <FakeInput placeholder="Rex, Wyvern…" />
                <p className="text-sm text-muted-foreground">
                  Stats, temps d'élevage, apprivoisement. <span className="text-primary underline">Se connecter</span> pour ta bibliothèque.
                </p>
              </div>
            ),
          },
        ]}
      />

      <Point
        n={31}
        title="Ce que fait le site"
        ask="Les quatre arguments sous le premier écran. Aujourd'hui quatre panneaux en grille."
        options={[
          {
            key: "Actuel",
            title: "quatre panneaux en grille",
            node: (
              <div className="grid grid-cols-2 gap-1.5">
                {HOME_FEATURES.map(([t, s]) => (
                  <Box key={t} title={t}>
                    <p className="text-muted-foreground">{s}</p>
                  </Box>
                ))}
              </div>
            ),
          },
          {
            key: "A",
            title: "Liste à filets",
            note: "Pas de cadres : une ligne par argument, titre à gauche.",
            node: (
              <dl className="divide-y">
                {HOME_FEATURES.map(([t, s]) => (
                  <div key={t} className="grid gap-1 py-1.5 @md:grid-cols-[2fr_3fr]">
                    <dt className="font-semibold">{t}</dt>
                    <dd className="text-sm text-muted-foreground">{s}</dd>
                  </div>
                ))}
              </dl>
            ),
          },
          {
            key: "B",
            title: "Parcours en étapes",
            note: "Importer → Bibliothèque → Plan → Minuteurs, dans l'ordre de jeu.",
            node: (
              <ol className="grid gap-1.5 @md:grid-cols-4">
                {["Importer", "Bibliothèque", "Plan d'élevage", "Minuteurs"].map((t, i) => (
                  <li key={t} className="border-t-2 border-primary pt-1 text-sm">
                    <span className="text-muted-foreground">{i + 1}.</span> {t}
                  </li>
                ))}
              </ol>
            ),
          },
          {
            key: "C",
            title: "Retirer la section",
            note: "Le premier écran suffit ; une ligne de liens vers les pages publiques reste.",
            node: <p className="text-sm text-muted-foreground">Espèces · Apprivoiser · Mentions légales</p>,
          },
        ]}
      />

      <Point
        n={32}
        title="Titre de l'accueil"
        ask="Le titre est ton choix. Quatre formulations, sans promesse ni chiffre inventé."
        options={[
          { key: "Actuel", title: "", node: <p className="text-3xl leading-none font-semibold [font-stretch:62%]">L'élevage ARK, sans prise de tête</p> },
          { key: "A", title: "La question du soir", node: <p className="text-3xl leading-none font-semibold [font-stretch:62%]">Quel couple accoupler ce soir ?</p> },
          { key: "B", title: "Le carnet de tribu", node: <p className="text-3xl leading-none font-semibold [font-stretch:62%]">Le carnet d'élevage de ta tribu, sur ARK Survival Ascended</p> },
          { key: "C", title: "Ce qui change d'ASB", node: <p className="text-3xl leading-none font-semibold [font-stretch:62%]">Tes lignées ARK, sur ton téléphone comme sur ton PC</p> },
        ]}
      />
    </Group>
  );
}

/* ------------------------------------------------------------------ connexion, invitation, compte, mentions (33 à 36) */

function ComptePoints() {
  const d = useDemo();
  const t = d.tribe;
  return (
    <Group id="compte" title="Connexion, invitation, compte, mentions" route="/connexion, /rejoindre/…, /compte, /mentions-legales">
      <Point
        n={33}
        title="Connexion"
        ask="EF-01 : un bouton Discord, et ce qu'on garde du compte (pseudo, avatar, jamais l'email)."
        options={[
          {
            key: "Actuel",
            title: "titre et panneau pleine largeur",
            node: (
              <div className="space-y-2">
                <p className="text-4xl leading-none font-semibold [font-stretch:62%]">Connexion</p>
                <p className="text-sm text-muted-foreground">Connecte-toi pour retrouver ta bibliothèque et celle de ta tribu.</p>
                <Box>
                  <Button type="button">Se connecter avec Discord</Button>
                  <p className="text-xs text-muted-foreground">On ne récupère que ton pseudo et ton avatar Discord, jamais ton email.</p>
                </Box>
              </div>
            ),
          },
          {
            key: "A",
            title: "Deux colonnes",
            note: "À gauche ce que le compte ouvre, à droite le bouton.",
            node: (
              <div className="grid gap-3 @md:grid-cols-2">
                <ul className="space-y-1 text-sm">
                  <li>Bibliothèque partagée avec la tribu</li>
                  <li>Plan d'élevage et minuteurs</li>
                  <li className="text-muted-foreground">Sans compte : espèces et apprivoisement</li>
                </ul>
                <Box>
                  <Button type="button" className="w-full">Se connecter avec Discord</Button>
                  <p className="text-xs text-muted-foreground">Pseudo et avatar seulement.</p>
                </Box>
              </div>
            ),
          },
          {
            key: "B",
            title: "Sans panneau",
            note: "Un gros bouton, la phrase sur les données juste dessous.",
            node: (
              <div className="space-y-2">
                <p className="text-4xl leading-none font-semibold [font-stretch:62%]">Connexion</p>
                <Button type="button" className="h-12 w-full text-base">Se connecter avec Discord</Button>
                <p className="text-xs text-muted-foreground">On garde ton pseudo et ton avatar Discord. Jamais ton email.</p>
              </div>
            ),
          },
          {
            key: "C",
            title: "Bandeau dans les pages publiques",
            note: "Plus de page à part : une ligne en haut d'Espèces et d'Apprivoiser.",
            node: (
              <div className="flex flex-wrap items-center justify-between gap-2 border-l-2 border-primary bg-primary/10 px-3 py-2 text-sm">
                <span>Ta bibliothèque et ta tribu t'attendent.</span>
                <Button type="button" size="sm">Se connecter avec Discord</Button>
              </div>
            ),
          },
        ]}
      />

      <Point
        n={34}
        title="Rejoindre une tribu (lien d'invitation)"
        ask="EF-04 : la page qu'ouvre un joueur depuis Discord."
        options={[
          {
            key: "Actuel",
            title: "titre et bouton",
            node: (
              <div className="space-y-2">
                <p className="text-3xl leading-none font-semibold break-words [font-stretch:62%]">Rejoindre « {t.name} »</p>
                <p className="text-sm text-muted-foreground">{t.members.length} membres partagent déjà leur bibliothèque d'élevage.</p>
                <Box>
                  <Button type="button" className="w-full">Rejoindre la tribu</Button>
                  <Button type="button" variant="ghost" className="w-full">Découvrir Ark-breeding</Button>
                </Box>
              </div>
            ),
          },
          {
            key: "A",
            title: "Carton d'invitation",
            note: "Le nom de la tribu en grand, ses membres en avatars.",
            node: (
              <Box title="Invitation de tribu">
                <p className="text-3xl leading-none font-semibold break-words [font-stretch:62%]">{t.name}</p>
                <p className="flex -space-x-1.5">
                  {t.members.slice(0, 5).map((m) => (
                    <Avatar key={m.userId} className="size-7 border-2 border-card">
                      {m.avatarUrl && <AvatarImage src={m.avatarUrl} alt="" />}
                      <AvatarFallback>{m.displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
                    </Avatar>
                  ))}
                </p>
                <div className="flex gap-2">
                  <Button type="button" size="sm">Rejoindre</Button>
                  <Button type="button" size="sm" variant="outline">Plus tard</Button>
                </div>
              </Box>
            ),
          },
          {
            key: "B",
            title: "Ce que ça change",
            note: "Avant de rejoindre : ce que tu partages, et que tu peux quitter.",
            node: (
              <div className="space-y-2 text-sm">
                <p className="text-2xl leading-none font-semibold break-words [font-stretch:62%]">Rejoindre « {t.name} »</p>
                <ul className="list-disc space-y-0.5 pl-5">
                  <li>Tu vois et complètes sa bibliothèque.</li>
                  <li>Ta tribu actuelle reste à toi : on change de tribu dans le menu du compte.</li>
                  <li>Tu peux la quitter quand tu veux.</li>
                </ul>
                <Button type="button" size="sm">Rejoindre</Button>
              </div>
            ),
          },
          {
            key: "C",
            title: "Une phrase, un bouton",
            node: (
              <p className="flex flex-wrap items-center gap-2 text-lg">
                <span className="min-w-0 break-words">
                  {t.members[0]?.displayName ?? "Un joueur"} t'invite dans <b>{t.name}</b>.
                </span>
                <Button type="button" size="sm">Rejoindre</Button>
              </p>
            ),
          },
        ]}
      />

      <Point
        n={35}
        title="Mon compte"
        ask="EF-20 : profil Discord et suppression du compte. Faut-il y lister les tribus du joueur ?"
        options={[
          {
            key: "Actuel",
            title: "profil, puis panneau rouge",
            node: (
              <div className="space-y-2">
                <Box title="Profil">
                  <p>Membre de 1 tribu</p>
                </Box>
                <Box title="Supprimer mon compte" tone="danger">
                  <FakeInput placeholder="Tape « SUPPRIMER »" />
                </Box>
              </div>
            ),
          },
          {
            key: "A",
            title: "Profil et tribus",
            note: "Les tribus du joueur avec leur serveur (D-37) ; suppression en bas.",
            node: (
              <div className="space-y-2">
                <Box title="Mes tribus">
                  <p className="flex justify-between gap-2">
                    <span className="truncate">{t.name}</span>
                    <span className="truncate text-muted-foreground">{t.server?.name ?? "réglages de la tribu"}</span>
                  </p>
                </Box>
                <Zone>Supprimer mon compte</Zone>
              </div>
            ),
          },
          {
            key: "B",
            title: "Suppression repliée",
            note: "La zone rouge ne s'ouvre qu'au clic sur « Supprimer mon compte… ».",
            node: (
              <div className="space-y-2">
                <Box title="Profil">
                  <p>Membre de 1 tribu</p>
                </Box>
                <p className="text-sm text-destructive underline underline-offset-2">Supprimer mon compte…</p>
              </div>
            ),
          },
          {
            key: "C",
            title: "Dans le menu du compte",
            note: "Plus de page : « Supprimer mon compte » dans le menu, avec la même confirmation.",
            node: (
              <div className="w-56 border bg-popover p-1 text-sm">
                {["Changer de tribu", "Mentions légales", "Se déconnecter"].map((x) => <p key={x} className="px-2 py-1">{x}</p>)}
                <p className="border-t px-2 py-1 text-destructive">Supprimer mon compte…</p>
              </div>
            ),
          },
        ]}
      />

      <Point
        n={36}
        title="Mentions légales et crédits"
        ask="Texte long, licence MIT d'ASB jointe (ENF-04)."
        options={[
          {
            key: "Actuel",
            title: "un article, licence en entier",
            node: (
              <div className="space-y-1.5">
                {["Site non officiel", "Éditeur et hébergement", "Données personnelles", "Crédits", "Licence MIT (bloc long)"].map((z, i) => (
                  <Zone key={z} className={cn(i === 4 && "min-h-16")}>{z}</Zone>
                ))}
              </div>
            ),
          },
          {
            key: "A",
            title: "Sommaire à gauche",
            node: (
              <div className="grid grid-cols-[1fr_3fr] gap-1.5">
                <div className="space-y-1 text-xs text-muted-foreground">
                  {["Non officiel", "Éditeur", "Données", "Crédits"].map((x) => <p key={x}>{x}</p>)}
                </div>
                <Zone className="min-h-24">texte</Zone>
              </div>
            ),
          },
          {
            key: "B",
            title: "Licence repliée",
            note: "« Lire la licence MIT » déplie le texte ; la page raccourcit de moitié.",
            node: (
              <div className="space-y-1.5">
                <Zone>Sections</Zone>
                <p className="text-sm text-primary">▸ Lire la licence MIT d'ARK Smart Breeding</p>
              </div>
            ),
          },
          {
            key: "C",
            title: "Sections en panneaux",
            node: (
              <div className="space-y-1.5">
                <Box title="Données personnelles" />
                <Box title="Crédits" />
              </div>
            ),
          },
        ]}
      />
    </Group>
  );
}

/* ------------------------------------------------------------------ états communs (37) */

function EtatsPoints() {
  return (
    <Group id="etats" title="États communs" route="404, chargement, erreurs">
      <Point
        n={37}
        title="Page introuvable et chargement"
        ask="Une adresse inconnue, et l'attente pendant le chargement des données."
        options={[
          {
            key: "Actuel",
            title: "texte seul",
            node: (
              <div className="space-y-3">
                <div>
                  <p className="text-4xl leading-none font-semibold [font-stretch:62%]">404</p>
                  <p className="mt-2 text-muted-foreground">Cette page n'existe pas.</p>
                </div>
                <p className="text-center text-muted-foreground">Chargement…</p>
              </div>
            ),
          },
          {
            key: "A",
            title: "Panneau avec les chemins",
            node: (
              <Box title="Page introuvable">
                <p>Cette adresse ne mène nulle part.</p>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" size="sm">Bibliothèque</Button>
                  <Button type="button" size="sm" variant="outline">Espèces</Button>
                </div>
              </Box>
            ),
          },
          {
            key: "B",
            title: "Recherche d'espèce",
            note: "Une adresse fausse vient souvent d'une espèce mal écrite.",
            node: (
              <div className="space-y-2">
                <p className="text-6xl leading-none font-semibold text-primary [font-stretch:58%]">404</p>
                <p className="text-sm text-muted-foreground">Cherches-tu une espèce ?</p>
                <FakeInput placeholder="Rex, Wyvern…" />
              </div>
            ),
          },
          {
            key: "C",
            title: "Chargement en silhouettes",
            note: "Les panneaux apparaissent vides à leur place, sans animation.",
            node: (
              <div className="space-y-1.5" aria-hidden>
                <div className="h-8 w-2/3 bg-panel-2" />
                <div className={cn("h-20 bg-card", PANEL_CUT)} />
                <div className={cn("h-20 bg-card", PANEL_CUT)} />
              </div>
            ),
          },
        ]}
      />
    </Group>
  );
}

/* ------------------------------------------------------------------ page */

const STORAGE_KEY = "choix-declinaison-v1";
/** Nom de la page pour l'envoi direct : `.retours/choix-declinaison.json` (vite-plugins/retours.ts). */
const PAGE_NAME = "choix-declinaison";
const POINT_COUNT = 37;
const SUMMARY: { id: string; page: string; points: [number, string][] }[] = [
  {
    id: "plan",
    page: "Plan d'élevage",
    points: [
      [1, "En-tête et résumé"], [2, "Interrupteur « Sans mutations »"], [3, "Choix des stats"], [4, "Carte d'un couple"], [5, "Rang et score"],
      [6, "Valeurs transmissibles"], [7, "Niveau du bébé et probabilités"], [8, "Bouton « Accoupler »"], [9, "Alerte : 20 mutations"],
      [10, "Alerte : deux parents mutés"], [11, "États vides"], [12, "Rendu mobile 375 px"],
    ],
  },
  { id: "fiche", page: "Fiche d'un dino", points: [[13, "En-tête"], [14, "Stats"], [15, "Compteurs de mutations"], [16, "Disposition"], [17, "Arbre généalogique"]] },
  { id: "minuteurs", page: "Minuteurs", points: [[18, "Lancer un minuteur"], [19, "Liste"], [20, "Terminé, liste vide"]] },
  { id: "tribu", page: "Tribu", points: [[21, "Disposition"], [22, "Membres"], [23, "Lien d'invitation"], [24, "Réglages du serveur"]] },
  { id: "ajout", page: "Ajouter à la main", points: [[25, "Saisie des stats"], [26, "Disposition du formulaire"]] },
  { id: "especes", page: "Espèces publiques", points: [[27, "Liste"], [28, "En-tête d'une fiche"], [29, "Stats de base"]] },
  { id: "accueil", page: "Accueil", points: [[30, "Premier écran"], [31, "Ce que fait le site"], [32, "Titre"]] },
  { id: "compte", page: "Connexion, compte…", points: [[33, "Connexion"], [34, "Rejoindre une tribu"], [35, "Mon compte"], [36, "Mentions légales"]] },
  { id: "etats", page: "États communs", points: [[37, "404 et chargement"]] },
];

export default function ChoixDeclinaison({ loaderData }: Route.ComponentProps) {
  const speciesData = useSpeciesData();
  if (!speciesData) return <p role="status" className="p-8 text-center text-muted-foreground">Chargement…</p>;
  return <Page speciesData={speciesData} real={loaderData.real} />;
}

function Page({ speciesData, real }: { speciesData: SpeciesData; real: Route.ComponentProps["loaderData"]["real"] }) {
  const option = speciesData.byId(SPECIES_ID);
  const species = speciesData.prepared(SPECIES_ID, OFFICIAL_SERVER_SETTINGS.multipliers);
  const [clean, setClean] = useState(false);
  const [excluded, setExcluded] = useState<Set<number>>(new Set());
  const [data, setData] = useState<Record<number, Feedback>>({});
  const [copied, setCopied] = useState<string | null>(null);
  const [sending, setSending] = useState<"idle" | "busy" | "ok" | "error">("idle");
  const [sendMsg, setSendMsg] = useState("");
  const [now] = useState(() => Date.now());

  // retours gardés dans le navigateur
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setData(JSON.parse(raw) as Record<number, Feedback>);
    } catch {
      /* stockage indisponible : la page marche sans */
    }
  }, []);
  const set = (n: number, f: Feedback) =>
    setData((d) => {
      const next = { ...d, [n]: f };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* idem */
      }
      return next;
    });

  const counters = useMemo(() => libraryMutations(EXAMPLE, () => species), [species]);
  const allStats = useMemo(() => (species ? breedableStats(species) : []), [species]);
  const stats = allStats.filter((s) => !excluded.has(s));
  const ctx = useMemo<X | null>(() => {
    if (!option || !species) return null;
    const pairs = buildPairs(EXAMPLE, counters, { stats, clean });
    const all = buildPairs(EXAMPLE, counters, { stats: allStats, clean });
    const lineBest = Array<number>(STATS_COUNT).fill(0);
    for (const s of allStats) lineBest[s] = all[0]?.env.linePoints[s] ?? 0;
    const mutated = EXAMPLE.map((c) => allStats.filter((s) => mutatedLevelsOf(c, s, counters.get(c.id)) > 0).length);
    return {
      label: option.label, species, times: breedingTimes(species.raw, OFFICIAL_SERVER_SETTINGS.multipliers),
      allStats, stats, excluded, clean, setClean,
      setExcluded,
      toggleStat: (s) => setExcluded((e) => { const n = new Set(e); if (n.has(s)) n.delete(s); else n.add(s); return n; }),
      line: EXAMPLE, pairs, lineBest,
      pairOf: (m, f, c) => buildPairs(EXAMPLE, counters, { stats: allStats, clean: c, only: [m, f] })[0]!,
      mutatedCount: { stats: mutated.reduce((a, b) => a + b, 0), dinos: mutated.filter((n) => n > 0).length },
    };
  }, [option, species, counters, allStats, stats.join(","), clean]); // eslint-disable-line react-hooks/exhaustive-deps

  // les autres pages : la bibliothèque du joueur si elle a de quoi montrer, sinon l'exemple
  const demo = useMemo<Demo | null>(() => {
    if (!ctx) return null;
    const lib = real?.library;
    if (real && lib && lib.creatures.length > 0) {
      const creatures = lib.creatures;
      // la fiche : un dino dont un parent est connu (arbre et mutations), sinon le premier
      const ids = new Set(creatures.map((c) => c.id));
      const creature = creatures.find((c) => (c.motherId && ids.has(c.motherId)) || (c.fatherId && ids.has(c.fatherId))) ?? creatures[0]!;
      return { real: true, speciesData, tribe: real.tribe, creatures, creature, timers: real.timers.length ? real.timers : exampleTimers(now, ctx.times), now };
    }
    const creatures = [...EXAMPLE, exampleChild()].map((c) => withValues(c, species));
    return {
      real: false,
      speciesData,
      tribe: real?.tribe ?? exampleTribe(now),
      creatures,
      creature: creatures[creatures.length - 1]!,
      timers: exampleTimers(now, ctx.times),
      now,
    };
  }, [ctx, real, speciesData, species, now]);

  if (!ctx || !species || !demo) return <p className="p-8 text-destructive">Espèce d'exemple introuvable.</p>;

  const lines = Array.from({ length: POINT_COUNT }, (_, i) => i + 1)
    .filter((n) => data[n]?.choice || data[n]?.note?.trim())
    .map((n) => [n, data[n]?.choice ?? "?", data[n]?.note?.trim()].filter(Boolean).join(" — "));
  const text = lines.join("\n");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Retours copiés.");
    } catch {
      toast.error("La copie est refusée : le texte est affiché en bas de page, à copier à la main.");
    }
    setCopied(text);
  }
  const titles = new Map(SUMMARY.flatMap((g) => g.points.map(([n, t]) => [n, `${g.page} · ${t}`] as const)));
  /** Tous les points, même ceux laissés sur « Actuel », écrits par le serveur de dev dans `.retours/`. */
  async function sendToClaude() {
    setSending("busy");
    setSendMsg("Envoi en cours…");
    const retours = Array.from({ length: POINT_COUNT }, (_, i) => i + 1).map((n) => ({
      point: n,
      titre: titles.get(n) ?? `Point ${n}`,
      choix: data[n]?.choice ?? "Actuel",
      commentaire: data[n]?.note?.trim() ?? "",
    }));
    try {
      const res = await fetch(`/__retours/${PAGE_NAME}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ page: PAGE_NAME, envoyeLe: new Date().toISOString(), retours }),
      });
      const body = (await res.json().catch(() => null)) as { ok?: boolean; erreur?: string } | null;
      if (res.ok && body?.ok) {
        setSending("ok");
        setSendMsg(`Envoyé — Claude a reçu ${retours.length} choix (${lines.length} avec un retour). Dis-lui dans le chat de les appliquer.`);
      } else if (!body) {
        setSending("error");
        setSendMsg("Envoi impossible : cette page n'est pas servie par le serveur de dev (npm run dev). Utilise « Copier mes retours » et colle le texte dans le chat.");
      } else {
        setSending("error");
        setSendMsg(`Envoi refusé par le serveur de dev : ${body.erreur ?? `erreur ${res.status}`}. Utilise « Copier mes retours » en attendant.`);
      }
    } catch {
      setSending("error");
      setSendMsg("Envoi impossible : le serveur de dev ne répond pas (est-il lancé ?). Utilise « Copier mes retours » et colle le texte dans le chat.");
    }
  }
  const sendButton = (size?: "sm") => (
    <Button type="button" size={size} disabled={sending === "busy"} aria-busy={sending === "busy"} onClick={() => void sendToClaude()}>
      <Send aria-hidden /> {sending === "busy" ? "Envoi…" : "Envoyer à Claude"}
    </Button>
  );
  const realTimers = !!real && real.timers.length > 0;

  return (
    <Ctx.Provider value={ctx}>
      <DemoCtx.Provider value={demo}>
        <Fb.Provider value={{ data, set }}>
          <div className="sticky top-0 z-30 border-b bg-card pt-[env(safe-area-inset-top)]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 md:px-6">
              <p className="mr-auto text-sm">
                <b className="text-primary">Page de choix temporaire</b>{" "}
                <span className="text-muted-foreground">
                  : {lines.length} point{lines.length > 1 ? "s" : ""} sur {POINT_COUNT} avec un retour
                </span>
              </p>
              {sendButton("sm")}
              <Button type="button" size="sm" variant="outline" disabled={!lines.length} onClick={() => void copy()}>
                <Copy aria-hidden /> Copier mes retours
              </Button>
            </div>
            {sending !== "idle" && sending !== "busy" && (
              <p className={cn("border-t px-4 py-1.5 text-sm md:px-6", sending === "ok" ? "text-clean" : "text-destructive")}>{sendMsg}</p>
            )}
          </div>
          <main className="space-y-14 px-4 [overflow-wrap:anywhere] py-6 md:px-6">
            <header className="space-y-3">
              <h1 className="text-4xl leading-none font-semibold [font-stretch:62%]">Déclinaison de la Console de tribu : page de choix</h1>
              <p className="max-w-3xl text-muted-foreground">
                Le thème, les panneaux à coins coupés, les titres étroits et les boutons en contour (D-35) sont déjà appliqués à toutes les pages : la colonne
                « Actuel » les montre. Ici, seulement ce qui reste à trancher : la mise en page de chaque élément. Coche ton choix, écris ce que tu veux améliorer, puis
                « Envoyer à Claude » : la session Claude reçoit tous les points (ceux sans choix comptent comme « Actuel ») et les applique.
                « Copier mes retours » reste en secours, à coller dans le chat.
              </p>
              <div className="max-w-3xl space-y-1 border-l-4 border-gold bg-gold/10 px-3 py-2 text-sm">
                <p>
                  <b className="text-gold">Plan d'élevage (1 à 12) : données d'exemple.</b> Huit Rex inventés (Ronce a 20 mutations, Brume et Tarn ont muté le poids) pour
                  montrer les alertes ; calculs du site, réglages officiels. Les réglages des points 2 et 3 sont partagés.
                </p>
                <p>
                  <b className="text-gold">Autres pages (13 à 37) : </b>
                  {demo.real
                    ? `ta bibliothèque (« ${demo.tribe.name} », ${demo.creatures.length} dinos)${realTimers ? " et tes minuteurs" : " ; minuteurs d'exemple (tu n'en as aucun en cours)"}.`
                    : real
                      ? `ta tribu « ${real.tribe.name} » ; ta bibliothèque est vide, la fiche et l'ajout montrent les Rex d'exemple.`
                      : "tu n'es pas connecté : Rex, tribu et minuteurs d'exemple, marqués « exemple ». Connecte-toi puis recharge pour voir tes données."}{" "}
                  Les espèces viennent du vrai catalogue. Rien n'est enregistré, aucun bouton n'agit.
                </p>
              </div>
              <nav aria-label="Points à trancher" className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                {SUMMARY.map((g) => (
                  <div key={g.id}>
                    <a href={`#${g.id}`} className="font-semibold text-gold hover:underline">
                      {g.page}
                    </a>
                    <ol>
                      {g.points.map(([n, t]) => (
                        <li key={n}>
                          <a href={`#point-${n}`} className="flex gap-2 py-0.5 hover:text-primary">
                            <span className="w-5 text-right text-muted-foreground tabular-nums">{n}</span>
                            <span className="underline-offset-3 hover:underline">{t}</span>
                            {(data[n]?.choice || data[n]?.note?.trim()) && (
                              <span className="ml-auto text-clean" role="img" aria-label="retour saisi">
                                ✓
                              </span>
                            )}
                          </a>
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}
              </nav>
            </header>

            <Group id="plan" title="Plan d'élevage" route="/lignee/:espece">
              <Points />
            </Group>
            <FichePoints />
            <MinuteursPoints />
            <TribuPoints />
            <AjoutPoints />
            <EspecesPoints />
            <AccueilPoints />
            <ComptePoints />
            <EtatsPoints />

            <section aria-labelledby="retours" className="space-y-3 border-t-2 border-primary pt-4">
              <h2 id="retours" className="text-2xl leading-tight font-semibold [font-stretch:65%]">Mes retours</h2>
              <div className="flex flex-wrap gap-3">
                {sendButton()}
                <Button type="button" variant="outline" disabled={!lines.length} onClick={() => void copy()}>
                  <Copy aria-hidden /> Copier mes retours
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={!lines.length}
                  onClick={() => {
                    if (confirm("Effacer tous les retours de cette page ?")) {
                      setData({});
                      setCopied(null);
                      try {
                        localStorage.removeItem(STORAGE_KEY);
                      } catch {
                        /* idem */
                      }
                    }
                  }}
                >
                  Tout effacer
                </Button>
              </div>
              <p role="status" aria-live="polite" className={cn("max-w-3xl text-sm", sending === "ok" ? "text-clean" : sending === "error" ? "text-destructive" : "text-muted-foreground")}>
                {sendMsg}
              </p>
              <label className="block max-w-3xl text-sm">
                <span className="mb-1 block text-muted-foreground">Texte à coller dans le chat</span>
                <textarea readOnly rows={Math.max(3, lines.length + 1)} value={copied ?? text} className="w-full border border-input bg-background px-3 py-2 font-mono text-sm" />
              </label>
            </section>
          </main>
        </Fb.Provider>
      </DemoCtx.Provider>
    </Ctx.Provider>
  );
}
