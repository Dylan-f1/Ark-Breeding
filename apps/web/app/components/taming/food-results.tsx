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
import { foodLabel } from "~/lib/food-names";
import { cn } from "~/lib/utils";
import { TamingCreature } from "./creature";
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

/** Does the knocked-out creature sleep long enough to eat everything? A state and a margin; if not, every item that keeps it asleep, with its quantity. */
function Verdict({ r, asleep }: { r: FoodResult; asleep: number }) {
  const short = r.torporNeeded > 0;
  const margin = Math.abs(asleep - r.seconds);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <span className={cn("inline-flex rounded-sm px-2 py-0.5 text-xs font-medium tracking-wide uppercase text-background", short ? "bg-mut" : "bg-clean")}>
          {short ? "Trop court" : "Suffisant"}
        </span>
        {asleep > 0 && (
          <div>
            <p className="text-sm text-muted-foreground">{short ? "Elle se réveille trop tôt de" : "Elle dort plus longtemps que le repas de"}</p>
            <p className="text-3xl font-semibold whitespace-nowrap tabular-nums">{formatDuration(margin)}</p>
          </div>
        )}
      </div>
      {short ? (
        <>
          <p className="text-sm text-muted-foreground">De quoi la garder endormie : un seul de ces objets suffit.</p>
          <dl className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
            {NARCOTICS.map(([key, name]) => (
              <div key={key} className="bg-card p-3">
                <dt className="text-sm text-muted-foreground first-letter:uppercase">{name}</dt>
                <dd className="text-2xl font-semibold tabular-nums">{n(r[key])}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p className="text-sm">Tu peux la laisser dormir : rien à prévoir, ni narcotiques, ni baies, ni biotoxines, ni champignons.</p>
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
  /** Name of the species in the picture index, for the watermark behind the detail. */
  imageName: string;
}

/** A list of foods with a bar for the time; the one picked (the fastest at first) is detailed on the right. */
export function FoodPicker({ rows, species, awake, asleep, imageName }: Props) {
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
          <span className={cn("min-w-0 break-words", row === current && "font-semibold")}>
            {foodLabel(row.name)}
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
        <label className="block space-y-1 text-sm lg:hidden">
          <span className="text-muted-foreground">Nourriture</span>
          <select
            value={current.name}
            onChange={(e) => setPick(e.target.value)}
            className="h-11 w-full rounded-md border bg-background px-2 text-base [&>*]:bg-card"
          >
            <optgroup label="Nourritures">
              {confirmed.map((r) => (
                <option key={r.name} value={r.name}>
                  {foodLabel(r.name)} · {formatDuration(r.result.seconds)}
                </option>
              ))}
            </optgroup>
            {kibble.length > 0 && (
              <optgroup label="Croquettes · à confirmer">
                {kibble.map((r) => (
                  <option key={r.name} value={r.name}>
                    {foodLabel(r.name)} · {formatDuration(r.result.seconds)}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </label>
      )}
      {rows.length > 1 && (
        <div className="hidden border py-1 lg:block lg:max-h-[32rem] lg:overflow-y-auto">
          <ul>{confirmed.map(item)}</ul>
          {kibble.length > 0 && (
            <>
              <p className="mt-2 border-t px-3 pt-2 pb-1 text-xs tracking-wide text-muted-foreground uppercase">Croquettes · à confirmer</p>
              <ul>{kibble.map(item)}</ul>
            </>
          )}
        </div>
      )}
      <div aria-live="polite" className={cn("relative overflow-hidden bg-card p-5", PANEL_CUT)}>
        <div aria-hidden="true" className="pointer-events-none absolute -right-6 -bottom-8 opacity-15">
          <TamingCreature name={imageName} paw={false} className="size-56 max-w-none" />
        </div>
        <div className="relative space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-lg font-semibold">
            {foodLabel(current.name)}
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
        {trusted ? (
          <div>
            <p className="flex justify-between gap-3 text-sm">
              <span>Efficacité</span>
              <b className="tabular-nums">{percent(r.effectiveness)}</b>
            </p>
            <span aria-hidden="true" className="block h-3 bg-muted">
              <span className="block h-3 bg-clean" style={{ width: `${Math.min(100, Math.max(1, r.effectiveness * 100))}%` }} />
            </span>
            <p className="mt-1 text-sm text-muted-foreground">+{n(r.bonusLevels)} niveaux bonus à l'apprivoisement</p>
          </div>
        ) : (
          <p className="text-sm">Efficacité et niveaux bonus : à confirmer.</p>
        )}
        {!awake && <Verdict r={r} asleep={asleep} />}
        </div>
      </div>
    </div>
  );
}
