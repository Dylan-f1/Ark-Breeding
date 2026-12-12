import { knockoutCounts, secondsUntilWakingUp, totalTorpor, type TamingRates, type TamingSpecies } from "@ark-breeding/core";
import { PANEL_CUT } from "~/components/taming/panel";
import { formatDuration } from "~/lib/species-page";

/** Highest body-part multiplier of the species (the head, mostly), when it is above ×1. */
const bestZone = (species: TamingSpecies) => Math.max(1, ...Object.values(species.boneDamageAdjusters ?? {}));

const n = (v: number) => v.toLocaleString("fr-FR");

interface KnockoutProps {
  species: TamingSpecies;
  level: number;
  rates: TamingRates;
  /** Aiming at the most sensitive zone; kept in the page so the link can carry it. */
  aimed: boolean;
  onAimed: (v: boolean) => void;
}

/** F5: the hits or shots it takes with every weapon, and how long the creature then sleeps. */
export function Knockout({ species, level, rates, aimed, onAimed }: KnockoutProps) {
  const zone = bestZone(species);
  const torpor = totalTorpor(species, level);
  const asleep = secondsUntilWakingUp(species, level, torpor, rates);
  const counts = knockoutCounts(species, level, aimed ? zone : 1);
  return (
    <section className="space-y-3" aria-labelledby="ko">
      <h2 id="ko" className="text-xl font-semibold">
        Mise KO
      </h2>
      <div className={`grid gap-x-12 gap-y-5 bg-card p-5 lg:grid-cols-[minmax(0,26rem)_1fr] ${PANEL_CUT}`}>
        <div className="space-y-3">
          <table className="w-full text-sm">
            <caption className="sr-only">Coups ou tirs nécessaires selon l'arme</caption>
            <thead className="text-left text-muted-foreground">
              <tr>
                <th className="pb-1 font-normal">Arme</th>
                <th className="pb-1 text-right font-normal">Coups ou tirs</th>
              </tr>
            </thead>
            <tbody>
              {counts.map((c) => (
                <tr key={c.id} className="border-t">
                  <th scope="row" className="py-2 text-left font-normal sm:py-1.5">
                    {c.label}
                  </th>
                  <td className="py-2 text-right text-lg font-semibold tabular-nums sm:py-1.5">{n(c.count)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {zone > 1 && (
            <label className="flex min-h-10 items-center gap-2 text-sm sm:min-h-0">
              <input type="checkbox" checked={aimed} onChange={(e) => onAimed(e.target.checked)} className="size-5 accent-(--primary) lg:size-4" />
              Viser la zone la plus sensible (×{zone.toLocaleString("fr-FR")})
            </label>
          )}
        </div>
        <div className="space-y-5">
          <div>
            <p className="text-sm text-muted-foreground">Torpeur à atteindre pour l'endormir</p>
            <p className="text-4xl font-semibold tabular-nums">{n(Math.ceil(torpor))}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Ensuite, elle dort sans narcotique pendant</p>
            <p className="text-4xl font-semibold whitespace-nowrap tabular-nums">{formatDuration(asleep)}</p>
          </div>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Dégâts d'une arme sans bonus : ceux d'ARK Smart Breeding, à confirmer en jeu (qualité de l'arme, munitions).
      </p>
    </section>
  );
}
