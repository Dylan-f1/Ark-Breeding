import { hasTrustedEffectiveness, type BossTribute, type FoodResult, type KnockoutMethod, type KnockoutWeaponId, type TamingMethod, type TamingMethodKind, type TamingSpecies } from "@ark-breeding/core";
import { PawPrint } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { PANEL_CUT } from "~/components/taming/panel";
import { Input } from "~/components/ui/input";
import { foodLabel } from "~/lib/food-names";
import { formatDuration as fd } from "~/lib/species-page";
import { cn } from "~/lib/utils";
import { TamingCreature } from "./creature";
import { FoodGrid } from "./food-grid";
import type { FoodRow } from "./food-results";
import { ItemIcon } from "./item-icon";
import { Steps, WatchOut, WikiCredit, day } from "./steps";

const n = (v: number) => v.toLocaleString("fr-FR");
const percent = (v: number) => `${(v * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`;

export function Panel({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("space-y-3 bg-card p-4", PANEL_CUT, className)}>
      {title && <h2 className="text-xl font-semibold">{title}</h2>}
      {children}
    </section>
  );
}

/** A short message in a panel (awake taming: no knock-out to prepare). */
export function Notice({ children }: { children: ReactNode }) {
  return (
    <Panel>
      <p className="text-lg">{children}</p>
    </Panel>
  );
}

/** An inventory slot of the game: what it is, then how many, with the item's picture when it has one. */
function Slot({ label, item, value, tone }: { label: string; item: string; value: string; tone?: "mut" | "clean" }) {
  return (
    <div className={cn("min-h-20 border bg-card p-3", PANEL_CUT)}>
      <p className="text-sm text-muted-foreground first-letter:uppercase">{label}</p>
      {/* wraps: a narrow slot puts a long number under the picture, the cut corners would clip it */}
      <div className="flex flex-wrap items-center gap-x-2">
        <ItemIcon name={item} size={32} />
        <p className={cn("text-3xl font-semibold tabular-nums", tone === "mut" && "text-mut", tone === "clean" && "text-clean")}>{value}</p>
      </div>
    </div>
  );
}

// the four items are alternatives: any one of them alone keeps the creature asleep
const NARCOTICS = [
  ["narcoberries", "baies narcotiques", "Narcoberry"],
  ["ascerbicMushrooms", "champignons acerbes", "Ascerbic Mushroom"],
  ["narcotics", "narcotiques", "Narcotic"],
  ["bioToxins", "biotoxines", "Bio Toxin"],
] as const;

/**
 * Does the knocked-out creature sleep long enough to eat everything? A state, one line, then the four
 * items (0 when nothing is needed). `byHand`: a creature knocked out its own way (EF-29) has items to
 * give before this, so the sentence only speaks of what keeps it asleep afterwards.
 */
export function Verdict({ result, asleep, byHand = false }: { result: FoodResult; asleep: number; byHand?: boolean }) {
  const short = result.torporNeeded > 0;
  const gap = fd(Math.abs(asleep - result.seconds));
  const advice = byHand
    ? short
      ? "Une fois endormie, prévois l'un de ces objets pour la garder endormie, un seul suffit :"
      : "Une fois endormie, rien de plus à prévoir pour la garder endormie :"
    : short
      ? "Prévois l'un de ces objets, un seul suffit :"
      : "Rien à prévoir, aucun de ces objets n'est nécessaire :";
  return (
    <Panel>
      <div aria-live="polite" className="space-y-2">
        <span className={cn("inline-flex rounded-sm px-2 py-0.5 text-xs font-medium tracking-wide uppercase text-background", short ? "bg-mut" : "bg-clean")}>
          {short ? "Trop court" : "Suffisant"}
        </span>
        <p className="text-3xl leading-tight font-semibold">
          {short ? "Elle se réveille avant la fin du repas : " : "Elle dort assez longtemps : "}
          <span className={cn("whitespace-nowrap", short ? "text-mut" : "text-clean")}>{short ? `il manque ${gap}` : `${gap} de marge`}</span>
        </p>
        <p className="text-muted-foreground">
          Le repas dure {fd(result.seconds)}, elle dort {fd(asleep)} sans narcotique.
        </p>
      </div>
      <p className="text-sm text-muted-foreground">{advice}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {NARCOTICS.map(([key, name, item]) => (
          <Slot key={key} label={name} item={item} value={short ? n(result[key]) : "0"} tone={short ? "mut" : "clean"} />
        ))}
      </div>
    </Panel>
  );
}

/**
 * Foods from the most to the least effective (the closer to 100 %, the better), the quickest first on a tie.
 */
export function rankRows(rows: FoodRow[]): FoodRow[] {
  // tenth of a percent: the same figure on screen is a tie
  const eff = (r: FoodRow) => Math.round(r.result.effectiveness * 1000);
  return [...rows].sort((a, b) => eff(b) - eff(a) || a.result.seconds - b.result.seconds);
}

/** The food picked in the list: how many, how long, how well. */
function FoodDetail({ row, species, best }: { row: FoodRow; species: TamingSpecies; best: boolean }) {
  const r = row.result;
  const trusted = hasTrustedEffectiveness(species);
  return (
    <div className="space-y-3">
      <div>
        <p className="text-lg font-semibold">
          {foodLabel(row.name)}
          {best && <span className="ml-2 text-sm font-normal text-primary">la plus efficace</span>}
          {row.fastest && <span className="ml-2 text-sm font-normal text-primary">le plus rapide</span>}
        </p>
        <div className="mt-1 flex flex-wrap items-end gap-x-6 gap-y-1">
          <div>
            <p className="text-sm text-muted-foreground">À donner</p>
            <p className="text-5xl font-semibold tabular-nums">{n(r.pieces)}</p>
          </div>
          <div className="pb-1">
            <p className="text-sm text-muted-foreground">Temps</p>
            <p className="text-2xl font-semibold whitespace-nowrap tabular-nums">{fd(r.seconds)}</p>
          </div>
        </div>
        {r.quantity > 1 && <p className="text-sm text-muted-foreground">par repas de {r.quantity}</p>}
      </div>
      {trusted ? (
        <div>
          <p className="flex justify-between gap-3 text-sm">
            <span>Efficacité</span>
            <b className="tabular-nums">{percent(r.effectiveness)}</b>
          </p>
          <span aria-hidden="true" className="block h-2.5 bg-muted">
            <span className="block h-2.5 bg-clean" style={{ width: `${Math.min(100, Math.max(1, r.effectiveness * 100))}%` }} />
          </span>
          <p className="mt-3 text-sm text-muted-foreground">Une fois apprivoisée</p>
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-3xl font-semibold whitespace-nowrap tabular-nums">Niveau {n(r.tamedLevel)}</span>
            <span className="text-sm text-muted-foreground whitespace-nowrap tabular-nums">+{n(r.bonusLevels)} niveaux bonus</span>
          </p>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Efficacité, niveaux bonus et niveau une fois apprivoisée : à confirmer.</p>
      )}
    </div>
  );
}

/** The food picked, in figures, above the inventory of all the foods (already ranked). */
export function FoodPanel({ rows, current, onPick, species, title }: { rows: FoodRow[]; current: FoodRow; onPick: (name: string) => void; species: TamingSpecies; title: string }) {
  return (
    <Panel title={title}>
      {species.foodsToConfirm && <p className="border-l-2 border-mut pl-3 text-sm">Quantités à confirmer en jeu</p>}
      <div aria-live="polite">
        <FoodDetail row={current} species={species} best={current === rows[0]} />
      </div>
      {rows.length > 1 && <FoodGrid rows={rows} current={current} onPick={onPick} />}
    </Panel>
  );
}

interface KoProps {
  counts: { id: KnockoutWeaponId; label: string; of: string; count: number; scalesWithDamage: boolean }[];
  /** What is typed in each weapon's damage field (missing = 100). */
  damageTexts: Partial<Record<KnockoutWeaponId, string>>;
  onDamageText: (id: KnockoutWeaponId, text: string) => void;
  /** Leaving a field: it is brought back to the value the page computes with. */
  onDamageBlur: (id: KnockoutWeaponId) => void;
  torpor: number;
  asleep: number;
  zone: number;
  aimed: boolean;
  onAimed: (v: boolean) => void;
}

/** One weapon: how many hits, then its damage in percent (a crafted weapon is rarely at 100 %). */
function WeaponSlot({ c, text, onText, onBlur }: { c: KoProps["counts"][number]; text: string; onText: (t: string) => void; onBlur: () => void }) {
  return (
    <div className={cn("min-h-20 space-y-2 border bg-card p-3", PANEL_CUT)}>
      <div>
        <p className="text-sm text-muted-foreground first-letter:uppercase">{c.label}</p>
        <p className="text-3xl font-semibold tabular-nums">{n(c.count)}</p>
      </div>
      {c.scalesWithDamage && (
        // on a 360 px phone the slot is narrow: the field goes under "Dégâts" instead of shrinking
        <label className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
          <span>
            Dégâts<span className="sr-only"> {c.of}, en %</span>
          </span>
          <span className="flex items-center gap-1">
            <Input
              name={`degats-${c.id}`}
              autoComplete="off"
              inputMode="decimal"
              value={text}
              onChange={(e) => onText(e.target.value.replace(/[^\d.,]/g, "").slice(0, 7))}
              // never an error: the field ends on the percentage the page computes with
              onBlur={onBlur}
              className="h-10 w-[7ch] px-2 text-right text-foreground tabular-nums"
            />
            <span aria-hidden="true">%</span>
          </span>
        </label>
      )}
    </div>
  );
}

/** Hits or shots with every weapon, as slots; then the torpor to reach and how long it lasts. */
export function KoPanel({ counts, damageTexts, onDamageText, onDamageBlur, torpor, asleep, zone, aimed, onAimed }: KoProps) {
  return (
    <Panel title="Mise KO">
      <ul className="grid grid-cols-2 gap-3">
        {counts.map((c) => (
          <li key={c.id}>
            <WeaponSlot c={c} text={damageTexts[c.id] ?? "100"} onText={(t) => onDamageText(c.id, t)} onBlur={() => onDamageBlur(c.id)} />
          </li>
        ))}
      </ul>
      {zone > 1 && (
        <label className="flex min-h-10 items-center gap-2 text-sm lg:min-h-0">
          <input type="checkbox" checked={aimed} onChange={(e) => onAimed(e.target.checked)} className="size-5 accent-(--primary) lg:size-4" />
          Viser la zone la plus sensible (×{zone.toLocaleString("fr-FR")})
        </label>
      )}
      <p className="text-sm text-muted-foreground">
        Torpeur à atteindre : <b className="text-base text-foreground tabular-nums">{n(Math.ceil(torpor))}</b>. Ensuite elle dort{" "}
        <b className="text-base text-foreground tabular-nums">{fd(asleep)}</b> sans narcotique.
      </p>
      <p className="text-xs text-muted-foreground">
        Les coups dépendent des dégâts saisis pour chaque arme (100 % = arme sans bonus, à lire sur l'arme en jeu). Dégâts de
        base d'ARK Smart Breeding.
      </p>
    </Panel>
  );
}

/** EF-29: a creature no weapon knocks out. What to give and how, in the place of the weapons. */
export function ManualKoPanel({ method, count }: { method: KnockoutMethod; count: number }) {
  return (
    <Panel title="Mise KO : à la main">
      <p>{method.summary}</p>
      <div className={cn("flex items-center gap-3 border bg-card p-3", PANEL_CUT)}>
        <ItemIcon name={method.item.name} size={48} />
        <p aria-live="polite" className="min-w-0 text-lg">
          <span className="text-3xl font-semibold tabular-nums">{n(count)}</span>
          {` ${foodLabel(method.item.name).toLowerCase()}${count > 1 ? "s" : ""} au minimum`}
        </p>
      </div>
      <Steps steps={method.steps} />
      <WatchOut traps={method.watchOut} />
      <div className="text-xs text-muted-foreground">
        <WikiCredit sources={method.sources} consulted={method.consulted} />
      </div>
    </Panel>
  );
}

/** A species with no figure here: no data, or a method other than KO or feeding. */
export function Unavailable({ special, label, imageName }: { special: boolean; label: string; imageName: string }) {
  return (
    <section role="status" className={cn("flex items-center gap-4 bg-card p-4", PANEL_CUT)}>
      <div className="relative size-20 shrink-0">
        <TamingCreature name={imageName} className="size-20 opacity-60 grayscale" />
      </div>
      <div className="space-y-2">
        <p className="flex items-center gap-2 text-lg font-semibold">
          <PawPrint aria-hidden="true" className="size-4 text-muted-foreground" />
          {special ? "Méthode propre à l'espèce" : "Pas encore de calcul"}
        </p>
        <p className="text-sm text-muted-foreground">
          {special
            ? `${label} ne s'apprivoise ni en la mettant KO ni en la nourrissant éveillée (un œuf à voler, par exemple).`
            : `${label} : les valeurs manquent dans nos données et on n'invente pas de chiffre.`}
        </p>
        <a
          href={`https://ark.wiki.gg/wiki/Special:Search?search=${encodeURIComponent(label)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 items-center rounded-md border border-primary px-3 text-sm text-primary hover:bg-primary/10"
        >
          Ouvrir le wiki d'ARK<span className="sr-only"> (nouvel onglet)</span>
        </a>
      </div>
    </section>
  );
}

const KIND_LABELS: Record<TamingMethodKind, string> = {
  egg: "Œuf à voler",
  minigame: "Épreuves sur son dos",
  offering: "Offrande et mini-jeu",
  passive: "Sans mise KO",
  altar: "Autel et combats",
  evolution: "Par évolution",
  boss: "Boss à battre",
  "not-tameable": "Ne s'apprivoise pas",
};

/** A boss: one line per difficulty, three columns only so a phone never scrolls sideways. */
function Tribute({ tribute }: { tribute: BossTribute }) {
  const cell = "border-b border-border/50 py-2 align-top";
  return (
    <div className={cn("space-y-2 bg-panel-2 p-4", PANEL_CUT)}>
      <table className="w-full text-sm tabular-nums">
        <caption className="pb-2 text-left text-lg font-semibold">Tribut et chance par difficulté</caption>
        <thead className="text-left text-xs text-muted-foreground">
          <tr className="border-b">
            <th scope="col" className="py-1 pr-3 font-normal">
              Difficulté
            </th>
            <th scope="col" className="py-1 pr-3 font-normal">
              Tribut
            </th>
            <th scope="col" className="py-1 text-right font-normal">
              Chance
            </th>
          </tr>
        </thead>
        <tbody>
          {tribute.rows.map((r) => (
            <tr key={r.difficulty}>
              <th scope="row" className={cn(cell, "pr-3 text-left")}>
                <span className="block text-base font-semibold">{r.difficulty}</span>
                <span className="block text-xs font-normal text-muted-foreground">joueur niveau {r.playerLevel}</span>
              </th>
              <td className={cn(cell, "pr-3")}>
                <ul>
                  {r.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </td>
              <td className={cn(cell, "text-right text-base font-semibold whitespace-nowrap")}>{r.chance} %</td>
            </tr>
          ))}
        </tbody>
      </table>
      {tribute.note && <p className="text-sm">{tribute.note}</p>}
    </div>
  );
}

/** What the steps say to give: each item with its picture when it has one, then the note. */
function ToGive({ items = [], note }: { items?: string[]; note?: string }) {
  if (items.length === 0 && !note) return null;
  return (
    <div className={cn("space-y-2 bg-panel-2 p-4", PANEL_CUT)}>
      <h3 className="text-lg font-semibold">À lui donner</h3>
      {items.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {items.map((name) => (
            <li key={name} className="flex min-h-11 items-center gap-2 border bg-card px-3 py-1 text-sm">
              <ItemIcon name={name} size={32} />
              {foodLabel(name)}
            </li>
          ))}
        </ul>
      )}
      {note && <p className="text-sm">{note}</p>}
    </div>
  );
}

/** D-42: a creature tamed another way, with its steps written from the ARK wiki (no figure computed). */
export function MethodPanel({ method, label, imageName, speciesSlug }: { method: TamingMethod; label: string; imageName: string; speciesSlug: string | null }) {
  return (
    <section aria-labelledby="method-title" className={cn("space-y-4 bg-card p-4", PANEL_CUT)}>
      <div className="flex items-start gap-4">
        <TamingCreature name={imageName} className="size-20 shrink-0" />
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-semibold tracking-wide text-primary uppercase">{KIND_LABELS[method.kind]}</p>
          <h2 id="method-title" className="text-xl font-semibold">
            {label}
          </h2>
          <p>{method.summary}</p>
        </div>
      </div>

      {method.notInAsb && (
        <p className="border-l-2 border-mut pl-3 text-sm">
          Nouveauté de {method.notInAsb.dlc}, sortie le {day(method.notInAsb.released)}. ARK Smart Breeding n'a pas encore ses
          valeurs : ni stats ni élevage ici, et cette créature n'entre pas encore dans la bibliothèque.
          {method.notInAsb.breedingUnknown && " On ne sait pas encore si elle se reproduit."}
        </p>
      )}

      {method.tribute && <Tribute tribute={method.tribute} />}

      <ToGive items={method.items} note={method.itemsNote} />

      <Steps steps={method.steps} />

      <WatchOut traps={method.watchOut} />

      {method.toConfirm && (
        <p className="text-sm font-semibold">À confirmer en jeu : la page du wiki est récente ou se contredit.</p>
      )}

      <div className="space-y-1 text-xs text-muted-foreground">
        <WikiCredit sources={method.sources} consulted={method.consulted} />
        {speciesSlug && method.kind !== "not-tameable" && (
          <p>
            <Link to={`/especes/${speciesSlug}`} className="underline underline-offset-2">
              Incubation et maturation : fiche de l'espèce
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
