import { knockoutCounts, secondsUntilWakingUp, totalTorpor, type TamingRates, type TamingSpecies } from "@ark-breeding/core";
import { Label } from "~/components/ui/label";
import { formatDuration } from "~/lib/species-page";
import { PANEL_CUT } from "~/components/taming/panel";

/** Highest body-part multiplier of the species (the head, mostly), when it is above ×1. */
const bestZone = (species: TamingSpecies) => Math.max(1, ...Object.values(species.boneDamageAdjusters ?? {}));

const n = (v: number) => v.toLocaleString("fr-FR");

interface KnockoutProps {
  species: TamingSpecies;
  level: number;
  rates: TamingRates;
  /** Weapon id and aim live in the page so the link can carry them. */
  weapon: string | null;
  onWeapon: (id: string) => void;
  aimed: boolean;
  onAimed: (v: boolean) => void;
}

/** F5: say which weapon you hold, get the hits or shots to knock the creature out and how long it then sleeps. */
export function Knockout({ species, level, rates, weapon, onWeapon, aimed, onAimed }: KnockoutProps) {
  const zone = bestZone(species);
  const torpor = totalTorpor(species, level);
  const asleep = secondsUntilWakingUp(species, level, torpor, rates);
  const counts = knockoutCounts(species, level, aimed ? zone : 1);
  const w = counts.find((c) => c.id === weapon) ?? counts[0];
  if (!w) return null;
  return (
    <section className="space-y-3" aria-labelledby="ko">
      <h2 id="ko" className="text-xl font-semibold">
        Mise KO
      </h2>
      <div className={`flex flex-wrap gap-x-12 gap-y-5 bg-card p-5 ${PANEL_CUT}`}>
        <div className="w-full max-w-72 space-y-1">
          <Label htmlFor="arme">Mon arme</Label>
          <select id="arme" name="arme" value={w.id} onChange={(e) => onWeapon(e.target.value)} className="h-9 w-full rounded-md border bg-background px-2 text-base md:text-sm">
            {counts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          {zone > 1 && (
            <label className="flex items-center gap-2 pt-1 text-sm">
              <input type="checkbox" checked={aimed} onChange={(e) => onAimed(e.target.checked)} className="size-5 accent-(--primary) lg:size-4" />
              Viser la zone la plus sensible (×{zone.toLocaleString("fr-FR")})
            </label>
          )}
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Coups ou tirs</p>
          <p className="text-4xl font-semibold tabular-nums">{n(w.count)}</p>
          <p className="text-sm text-muted-foreground">pour {n(Math.ceil(torpor))} de torpeur</p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Reste endormie sans narcotique</p>
          <p className="text-4xl font-semibold whitespace-nowrap tabular-nums">{formatDuration(asleep)}</p>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Dégâts d'une arme sans bonus : ceux d'ARK Smart Breeding, à confirmer en jeu (qualité de l'arme, munitions).
      </p>
    </section>
  );
}
