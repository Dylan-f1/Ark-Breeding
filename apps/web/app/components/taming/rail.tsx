import type { TamingRates } from "@ark-breeding/core";
import { PANEL_CUT } from "~/components/taming/panel";
import { SpeciesPicker, type SpeciesOption } from "~/components/taming/species-picker";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { cn } from "~/lib/utils";

export const MAX_LEVEL = 600;

export interface RailProps {
  species: SpeciesOption[];
  speciesId: string;
  onSpecies: (id: string) => void;
  levelText: string;
  onLevelText: (t: string) => void;
  /** The level the page computes with (always between 1 and MAX_LEVEL). */
  level: number;
  rates: TamingRates;
  source: string;
  onRates: (rates: TamingRates, source: string) => void;
  /** The species can be tamed awake as well as knocked out. */
  canAwake: boolean;
  awakeChoice: boolean;
  /** The page computes an awake taming (the species allows nothing else, or the player chose it). */
  awake: boolean;
  onAwake: (v: boolean) => void;
  elixir: boolean;
  onElixir: (v: boolean) => void;
}

const RATE_FIELDS = [
  { key: "tamingSpeed", label: "Vitesse d'apprivoisement" },
  { key: "foodDrain", label: "Consommation de nourriture des dinos" },
  { key: "wildFoodDrain", label: "Consommation de nourriture des sauvages" },
  { key: "torporDrain", label: "Usure de la torpeur des sauvages" },
] as const;

const parse = (t: string) => Number.parseFloat(t.replace(",", "."));

const step = "grid size-11 shrink-0 place-items-center rounded-md border border-input text-xl hover:border-foreground disabled:opacity-40 lg:size-10";

/** D-41 redesign: the input column. Species, level, then one line that says which settings are on. */
export function TamingRail(p: RailProps) {
  const set = (v: number) => p.onLevelText(String(Math.min(MAX_LEVEL, Math.max(1, v))));
  return (
    <div className={cn("space-y-4 bg-card p-4 lg:sticky lg:top-4", PANEL_CUT)}>
      <SpeciesPicker options={p.species} value={p.speciesId} onChange={p.onSpecies} />
      <div>
        <label htmlFor="niveau" className="text-sm text-muted-foreground">
          Niveau
        </label>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Niveau moins un" disabled={p.level <= 1} onClick={() => set(p.level - 1)} className={step}>
            −
          </button>
          <input
            id="niveau"
            name="niveau"
            autoComplete="off"
            inputMode="numeric"
            value={p.levelText}
            onChange={(e) => p.onLevelText(e.target.value.replace(/\D/g, "").slice(0, 3))}
            // never an error: whatever is typed, the field ends on a level the page can compute
            onBlur={() => p.onLevelText(String(p.level))}
            className="w-[4.5ch] border-b-2 border-primary bg-transparent text-center text-3xl font-semibold tabular-nums text-primary"
          />
          <button type="button" aria-label="Niveau plus un" disabled={p.level >= MAX_LEVEL} onClick={() => set(p.level + 1)} className={step}>
            +
          </button>
        </div>
      </div>
      <input
        type="range"
        min={1}
        max={MAX_LEVEL}
        value={p.level}
        onChange={(e) => set(Number(e.target.value))}
        aria-label="Niveau, curseur"
        className="h-6 w-full accent-(--primary)"
      />
      <Settings {...p} />
    </div>
  );
}

function RateInput({ f, rates, onRates }: { f: (typeof RATE_FIELDS)[number]; rates: TamingRates; onRates: RailProps["onRates"] }) {
  return (
    <Input
      id={`taux-${f.key}`}
      inputMode="decimal"
      defaultValue={String(rates[f.key]).replace(".", ",")}
      key={`${f.key}-${rates[f.key]}`}
      onBlur={(e) => {
        const v = parse(e.target.value);
        if (v > 0) onRates({ ...rates, [f.key]: v }, "Taux saisis ici");
      }}
    />
  );
}

/** One line that says what is on; the detail only when asked. */
function Settings(p: RailProps) {
  return (
    <details className="text-sm">
      <summary className="cursor-pointer py-1 text-muted-foreground [overflow-wrap:anywhere]">
        {p.source}, élixir {p.elixir ? "oui" : "non"}, {p.awake ? "éveillée" : "mise KO"}.{" "}
        <span className="text-primary underline decoration-dotted underline-offset-4">Changer</span>
      </summary>
      <div className="mt-3 space-y-3">
        <label className="flex min-h-10 items-center gap-2">
          <input type="checkbox" checked={p.elixir} onChange={(e) => p.onElixir(e.target.checked)} className="size-5 accent-(--primary)" />
          Élixir sanguin
        </label>
        {p.canAwake && (
          <label className="flex min-h-10 items-center gap-2">
            <input type="checkbox" checked={p.awakeChoice} onChange={(e) => p.onAwake(e.target.checked)} className="size-5 accent-(--primary)" />
            Apprivoiser éveillée, sans KO
          </label>
        )}
        {RATE_FIELDS.map((f) => (
          <div key={f.key} className="space-y-1">
            <Label htmlFor={`taux-${f.key}`}>{f.label}</Label>
            <RateInput f={f} rates={p.rates} onRates={p.onRates} />
          </div>
        ))}
        <p className="text-xs text-muted-foreground">Connecté, les taux de ta tribu se règlent dans la page Tribu (ou se collent depuis le Game.ini).</p>
      </div>
    </details>
  );
}
