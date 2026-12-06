import type { TamingRates } from "@ark-breeding/core";
import type { ReactNode } from "react";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { cn } from "~/lib/utils";

export interface SpeciesOption {
  id: string;
  label: string;
  /** Species with no figure here (no data, or a method other than KO or feeding). */
  unavailable: boolean;
}

export interface TamingFormProps {
  species: SpeciesOption[];
  speciesId: string;
  onSpecies: (id: string) => void;
  levelText: string;
  onLevelText: (t: string) => void;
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
  { key: "torporDrain", label: "Usure du torpeur des sauvages" },
] as const;

const parse = (t: string) => Number.parseFloat(t.replace(",", "."));

function RatesEditor({ rates, source, onRates }: Pick<TamingFormProps, "rates" | "source" | "onRates">) {
  return (
    <details className="text-sm">
      <summary className="inline-block cursor-pointer py-2 text-muted-foreground underline decoration-dotted sm:py-0">{source}</summary>
      <div className="mt-3 grid gap-4 sm:grid-cols-4">
        {RATE_FIELDS.map((f) => (
          <div key={f.key} className="space-y-1">
            <Label htmlFor={`taux-${f.key}`}>{f.label}</Label>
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
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Connecté, les taux de ta tribu se règlent dans la page Tribu (ou se collent depuis le Game.ini).
      </p>
    </details>
  );
}

function Chip({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn("h-10 rounded-md border px-3 text-sm sm:h-8", pressed ? "border-primary bg-primary/12 text-primary" : "border-input hover:border-foreground")}
    >
      {children}
    </button>
  );
}

/** A sentence to fill in, in big type: « Apprivoiser un Rex de niveau 150 ». */
export function TamingForm(p: TamingFormProps) {
  return (
    <div className="space-y-4">
      <p className="text-2xl leading-relaxed md:text-3xl">
        <span className="block sm:inline">
        <label htmlFor="espece" className="text-muted-foreground">
          Apprivoiser un{" "}
        </label>
        <select
          id="espece"
          name="espece"
          translate="no"
          value={p.speciesId}
          onChange={(e) => p.onSpecies(e.target.value)}
          className="max-w-full border-b-2 border-primary bg-transparent font-semibold text-primary [&>option]:bg-card [&>option]:text-foreground"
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
        </span>
        <label htmlFor="niveau" className="text-muted-foreground">
          {" "}
          de niveau{" "}
        </label>
        <input
          id="niveau"
          name="niveau"
          autoComplete="off"
          inputMode="numeric"
          value={p.levelText}
          onChange={(e) => p.onLevelText(e.target.value.replace(/\D/g, "").slice(0, 3))}
          className="w-[3.2ch] border-b-2 border-primary bg-transparent text-center font-semibold tabular-nums text-primary"
        />
      </p>
      <div className="flex flex-wrap gap-2">
        {p.canAwake && (
          <Chip pressed={p.awakeChoice} onClick={() => p.onAwake(!p.awakeChoice)}>
            Éveillée, sans KO
          </Chip>
        )}
        <Chip pressed={p.elixir} onClick={() => p.onElixir(!p.elixir)}>
          Élixir sanguin
        </Chip>
      </div>
      <RatesEditor rates={p.rates} source={p.source} onRates={p.onRates} />
    </div>
  );
}
