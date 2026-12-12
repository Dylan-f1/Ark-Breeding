import type { TamingRates } from "@ark-breeding/core";
import { useEffect, useState } from "react";
import { TamingCreature } from "~/components/taming/creature";
import { PANEL_CUT } from "~/components/taming/panel";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { cn } from "~/lib/utils";

export interface SpeciesOption {
  id: string;
  label: string;
  /** Name of the species in the picture index (ASB display name). */
  imageName: string;
  /** Species with no figure here (no data, or a method other than KO or feeding). */
  unavailable: boolean;
}

export const MAX_LEVEL = 600;

export interface TamingFormProps {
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

type RateField = (typeof RATE_FIELDS)[number];

function RateInput({ f, rates, onRates, className }: { f: RateField; rates: TamingRates; onRates: TamingFormProps["onRates"]; className?: string }) {
  return (
    <Input
      id={`taux-${f.key}`}
      inputMode="decimal"
      className={className}
      defaultValue={String(rates[f.key]).replace(".", ",")}
      key={`${f.key}-${rates[f.key]}`}
      onBlur={(e) => {
        const v = parse(e.target.value);
        if (v > 0) onRates({ ...rates, [f.key]: v }, "Taux saisis ici");
      }}
    />
  );
}

function RatesEditor({ rates, source, onRates }: Pick<TamingFormProps, "rates" | "source" | "onRates">) {
  return (
    <details className="text-sm">
      <summary className="inline-block cursor-pointer py-2 text-muted-foreground underline decoration-dotted sm:py-0">{source}</summary>
      <div className="mt-3 grid gap-4 sm:grid-cols-3">
        {RATE_FIELDS.slice(1).map((f) => (
          <div key={f.key} className="space-y-1">
            <Label htmlFor={`taux-${f.key}`}>{f.label}</Label>
            <RateInput f={f} rates={rates} onRates={onRates} />
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Connecté, les taux de ta tribu se règlent dans la page Tribu (ou se collent depuis le Game.ini).
      </p>
    </details>
  );
}

const step = "grid size-10 place-items-center rounded-md border border-input text-xl hover:border-foreground disabled:opacity-40 sm:size-9";

/** The creature, its level (typed, stepped or slid across the whole panel), then the options. */
export function TamingForm(p: TamingFormProps) {
  const current = p.species.find((s) => s.id === p.speciesId);
  const set = (v: number) => p.onLevelText(String(Math.min(MAX_LEVEL, Math.max(1, v))));
  return (
    <div className="space-y-4">
      <div className={cn("space-y-4 bg-card p-5", PANEL_CUT)}>
        <div className="flex items-center gap-4 sm:gap-5">
          {current && <TamingCreature name={current.imageName} className="size-14 shrink-0 sm:size-28" />}
          <div className="min-w-0 flex-1 space-y-2">
            <div>
              <label htmlFor="espece" className="text-sm tracking-wide text-muted-foreground uppercase">
                Apprivoiser
              </label>
              <select
                id="espece"
                name="espece"
                translate="no"
                value={p.speciesId}
                onChange={(e) => p.onSpecies(e.target.value)}
                className="block w-full max-w-full border-b-2 border-primary bg-transparent text-2xl font-semibold text-primary sm:text-4xl [&>option]:bg-card [&>option]:text-foreground"
              >
                <optgroup label="Calculables">
                  {p.species.filter((s) => !s.unavailable).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Sans calcul pour l'instant">
                  {p.species.filter((s) => s.unavailable).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="niveau" className="mr-1 text-lg text-muted-foreground">
                niveau
              </label>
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
      </div>

      <Options {...p} />
    </div>
  );
}

/** On a phone the options fold into one line that says what is on; from sm up they are always shown. */
function Options(p: TamingFormProps) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 640px)");
    const sync = () => wide.matches && setOpen(true);
    sync();
    wide.addEventListener("change", sync);
    return () => wide.removeEventListener("change", sync);
  }, []);
  const on = [p.awakeChoice && "éveillée", p.elixir && "élixir", p.rates.tamingSpeed !== 1 && `vitesse ×${p.rates.tamingSpeed.toLocaleString("fr-FR")}`].filter(Boolean);
  return (
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="max-sm:border max-sm:px-3 max-sm:py-2">
      <summary className="cursor-pointer py-1 text-sm sm:hidden">
        Options <span className="text-muted-foreground">· {on.length ? on.join(", ") : "aucune active"}</span>
      </summary>
      <div className="mt-3 space-y-4 sm:mt-0">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
          {p.canAwake && (
            <div role="group" aria-label="Méthode" className="inline-flex overflow-hidden rounded-md border border-input">
              <button type="button" aria-pressed={!p.awakeChoice} onClick={() => p.onAwake(false)} className={cn("min-h-10 px-3 sm:min-h-8", !p.awakeChoice && "bg-primary/12 text-primary")}>
                Mise KO
              </button>
              <button type="button" aria-pressed={p.awakeChoice} onClick={() => p.onAwake(true)} className={cn("min-h-10 border-l border-input px-3 sm:min-h-8", p.awakeChoice && "bg-primary/12 text-primary")}>
                Éveillée
              </button>
            </div>
          )}
          <label className="flex min-h-10 items-center gap-2 sm:min-h-0">
            <input type="checkbox" checked={p.elixir} onChange={(e) => p.onElixir(e.target.checked)} className="size-5 accent-(--primary) sm:size-4" />
            Élixir sanguin
          </label>
          <div className="flex items-center gap-2">
            <Label htmlFor="taux-tamingSpeed">Vitesse d'apprivoisement ×</Label>
            <RateInput f={RATE_FIELDS[0]} rates={p.rates} onRates={p.onRates} className="h-9 w-20" />
          </div>
        </div>
        <RatesEditor rates={p.rates} source={p.source} onRates={p.onRates} />
      </div>
    </details>
  );
}
