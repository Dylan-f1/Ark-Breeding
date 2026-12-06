import {
  hasTrustedEffectiveness,
  tameWithFood,
  tamingFoods,
  type FoodResult,
  type FoodTable,
  type TamingFood,
  type TamingOptions,
  type TamingRates,
  type TamingSpecies,
} from "@ark-breeding/core";
import { useState } from "react";
import { Badge } from "~/components/ui/badge";
import { formatDuration } from "~/lib/species-page";
import { cn } from "~/lib/utils";
import { PANEL_CUT } from "./panel";

// D-35: square tags, like the interface of the game (the shadcn badge is a pill)
const TAG = "rounded-sm uppercase tracking-wide";

export interface FoodRow {
  name: string;
  food: TamingFood;
  result: FoodResult;
  /** Kibble times and values ASB marks as unconfirmed: shown with « à confirmer en jeu ». */
  unconfirmed: boolean;
  /** Fastest of the confirmed foods (a kibble time is not a promise, so it never wins). */
  fastest: boolean;
}

/** Every food the species takes, fastest first. */
export function foodRows(species: TamingSpecies, defaults: FoodTable, level: number, rates: TamingRates, options: TamingOptions): FoodRow[] {
  const rows = tamingFoods(species, defaults)
    .flatMap(({ name, food }) => {
      const result = tameWithFood(species, defaults, level, name, rates, options);
      return result ? [{ name, food, result, unconfirmed: !!food.u || /kibble/i.test(name), fastest: false }] : [];
    })
    .sort((a, b) => a.result.seconds - b.result.seconds);
  const best = rows.find((r) => !r.unconfirmed);
  if (best) best.fastest = true;
  return rows;
}

const n = (v: number) => v.toLocaleString("fr-FR");
// no-break space: the % never ends up alone on the next line
const percent = (v: number) => `${(v * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`;

// the four items are alternatives: any one of them alone keeps the creature asleep
const NARCOTICS = [
  ["narcoberries", "baies narcotiques"],
  ["ascerbicMushrooms", "champignons acerbes"],
  ["narcotics", "narcotiques"],
  ["bioToxins", "biotoxines"],
] as const;

type NarcoticKey = (typeof NARCOTICS)[number][0];

/** Does the knocked-out creature sleep long enough to eat everything? Same scale for both durations; if not, which item keeps it asleep. */
function Verdict({ r, asleep, stock, onStock }: { r: FoodResult; asleep: number; stock: NarcoticKey; onStock: (k: NarcoticKey) => void }) {
  const short = r.torporNeeded > 0;
  const margin = Math.abs(asleep - r.seconds);
  const label = NARCOTICS.find(([key]) => key === stock)![1];
  const line = short
    ? `Elle se réveille ${formatDuration(margin)} avant la fin : prévois ${n(r[stock])} ${label}.`
    : asleep > 0
      ? `Elle dort assez longtemps, avec ${formatDuration(margin)} de marge : pas de narcotiques.`
      : "Pas de narcotiques nécessaires.";
  const longest = Math.max(asleep, r.seconds, 1);
  const bar = (name: string, seconds: number, tone: string) => (
    <div className="grid grid-cols-[8.5rem_1fr_auto] items-center gap-3 text-sm">
      <span className="text-muted-foreground">{name}</span>
      <span aria-hidden="true" className="block h-2 bg-muted">
        <span className={cn("block h-2", tone)} style={{ width: `${Math.max(1, (seconds / longest) * 100)}%` }} />
      </span>
      <span className="tabular-nums whitespace-nowrap">{formatDuration(seconds)}</span>
    </div>
  );
  return (
    <div className={cn("space-y-3 border-l-2 pl-4", short ? "border-mut" : "border-clean")}>
      <p className="font-medium">{line}</p>
      <div className="space-y-1.5">
        {bar("Apprivoisement", r.seconds, short ? "bg-mut" : "bg-clean")}
        {bar("Sommeil après KO", asleep, "bg-primary")}
      </div>
      {short && (
        <fieldset className="space-y-1.5">
          <legend className="mb-1.5 text-sm text-muted-foreground">Avec quoi la garder endormie ?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {NARCOTICS.map(([key, name]) => (
              <label key={key} className="block">
                <input
                  type="radio"
                  name="narcotique"
                  value={key}
                  checked={stock === key}
                  onChange={() => onStock(key)}
                  className="peer sr-only"
                />
                <span className="flex min-h-10 items-center justify-between gap-3 rounded-md border border-input px-3 text-sm peer-checked:border-primary peer-checked:bg-primary/12 peer-checked:text-primary peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50 hover:border-foreground">
                  <span className="first-letter:uppercase">{name}</span>
                  <span className="font-semibold tabular-nums">{n(r[key])}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </div>
  );
}

interface Props {
  rows: FoodRow[];
  species: TamingSpecies;
  awake: boolean;
  /** Seconds a creature stays asleep once fully knocked out (for the verdict). */
  asleep: number;
}

/** A list of foods with a bar for the time; the one picked (the fastest at first) is detailed on the right. */
export function FoodPicker({ rows, species, awake, asleep }: Props) {
  const [stock, setStock] = useState<NarcoticKey>("narcotics");
  const trusted = hasTrustedEffectiveness(species);
  const [pick, setPick] = useState<string | null>(null);
  const current = rows.find((r) => r.name === pick) ?? rows.find((r) => r.fastest) ?? rows[0];
  if (!current) return null;
  const confirmed = rows.filter((r) => !r.unconfirmed);
  const kibble = rows.filter((r) => r.unconfirmed);
  const longest = Math.max(...rows.map((r) => r.result.seconds));
  const item = (row: FoodRow) => (
    <li key={row.name}>
      <button
        type="button"
        aria-pressed={row === current}
        onClick={() => setPick(row.name)}
        className={cn("block w-full border-l-2 px-3 py-2.5 text-left text-sm hover:bg-accent lg:py-1.5", row === current ? "border-primary bg-primary/10" : "border-transparent")}
      >
        <span className="flex justify-between gap-3">
          <span translate="no" className={cn("min-w-0 break-words", row === current && "font-semibold")}>
            {row.name}
          </span>
          <span className="shrink-0 tabular-nums whitespace-nowrap text-muted-foreground">{formatDuration(row.result.seconds)}</span>
        </span>
        <span aria-hidden="true" className="mt-1 block h-1 bg-muted">
          <span className={cn("block h-1", row.fastest ? "bg-primary" : "bg-muted-foreground/50")} style={{ width: `${Math.max(2, (row.result.seconds / longest) * 100)}%` }} />
        </span>
      </button>
    </li>
  );
  const r = current.result;
  return (
    <div className={cn("grid gap-4", rows.length > 1 && "lg:grid-cols-[minmax(0,20rem)_1fr]")}>
      {/* a list of one food is just the detail again */}
      {rows.length > 1 && (
        <div className="border py-1 lg:max-h-[32rem] lg:overflow-y-auto">
          <ul>{confirmed.map(item)}</ul>
          {kibble.length > 0 && (
            <>
              <p className="mt-2 border-t px-3 pt-2 pb-1 text-xs tracking-wide text-muted-foreground uppercase">Croquettes · à confirmer</p>
              <ul>{kibble.map(item)}</ul>
            </>
          )}
        </div>
      )}
      <div aria-live="polite" className={cn("order-first space-y-5 bg-card p-5 lg:order-none", PANEL_CUT)}>
        <div className="flex flex-wrap items-center gap-2">
          <h3 translate="no" className="text-lg font-semibold">
            {current.name}
          </h3>
          {current.fastest && rows.length > 1 && <Badge className={TAG}>Le plus rapide</Badge>}
          {current.unconfirmed && (
            <Badge variant="outline" className={TAG}>
              à confirmer en jeu
            </Badge>
          )}
        </div>
        <div className="flex flex-wrap gap-x-12 gap-y-4">
          <div>
            <p className="text-sm text-muted-foreground">À donner</p>
            <p className="text-4xl font-semibold tabular-nums">{n(r.pieces)}</p>
            {r.quantity > 1 && <p className="text-sm text-muted-foreground">par repas de {r.quantity}</p>}
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Temps pour l'apprivoiser</p>
            <p className="text-4xl font-semibold whitespace-nowrap tabular-nums">{formatDuration(r.seconds)}</p>
          </div>
        </div>
        <p className="text-sm">
          Efficacité <b className="tabular-nums">{trusted ? percent(r.effectiveness) : "à confirmer"}</b>
          <span className="text-muted-foreground"> · </span>
          Niveaux bonus <b className="tabular-nums">{trusted ? `+${n(r.bonusLevels)}` : "à confirmer"}</b>
        </p>
        {!awake && <Verdict r={r} asleep={asleep} stock={stock} onStock={setStock} />}
      </div>
    </div>
  );
}
