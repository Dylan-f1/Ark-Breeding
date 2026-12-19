import { hasTrustedEffectiveness, type FoodResult, type KnockoutWeaponId, type TamingMethod, type TamingMethodKind, type TamingSpecies } from "@ark-breeding/core";
import { PawPrint } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { PANEL_CUT } from "~/components/taming/panel";
import { Input } from "~/components/ui/input";
import { foodLabel } from "~/lib/food-names";
import { formatDuration as fd } from "~/lib/species-page";
import { cn } from "~/lib/utils";
import { TamingCreature } from "./creature";
import type { FoodRow } from "./food-results";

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

/** An inventory slot of the game: what it is, then how many. */
function Slot({ label, value, tone }: { label: string; value: string; tone?: "mut" | "clean" }) {
  return (
    <div className={cn("min-h-20 border bg-card p-3", PANEL_CUT)}>
      <p className="text-sm text-muted-foreground first-letter:uppercase">{label}</p>
      <p className={cn("text-3xl font-semibold tabular-nums", tone === "mut" && "text-mut", tone === "clean" && "text-clean")}>{value}</p>
    </div>
  );
}

// the four items are alternatives: any one of them alone keeps the creature asleep
const NARCOTICS = [
  ["narcoberries", "baies narcotiques"],
  ["ascerbicMushrooms", "champignons acerbes"],
  ["narcotics", "narcotiques"],
  ["bioToxins", "biotoxines"],
] as const;

/** Does the knocked-out creature sleep long enough to eat everything? A state, one line, then the four items (0 when nothing is needed). */
export function Verdict({ result, asleep }: { result: FoodResult; asleep: number }) {
  const short = result.torporNeeded > 0;
  const gap = fd(Math.abs(asleep - result.seconds));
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
      <p className="text-sm text-muted-foreground">{short ? "Prévois l'un de ces objets, un seul suffit :" : "Rien à prévoir, aucun de ces objets n'est nécessaire :"}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {NARCOTICS.map(([key, name]) => (
          <Slot key={key} label={name} value={short ? n(result[key]) : "0"} tone={short ? "mut" : "clean"} />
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

/** Foods from the most to the least effective (already ranked); the one picked is detailed above. */
export function FoodPanel({ rows, current, onPick, species, title }: { rows: FoodRow[]; current: FoodRow; onPick: (name: string) => void; species: TamingSpecies; title: string }) {
  const mostEffective = rows[0];
  const longest = Math.max(...rows.map((r) => r.result.seconds));
  const item = (row: FoodRow) => (
    <li key={row.name} className="relative">
      <button
        type="button"
        aria-pressed={row === current}
        onClick={() => onPick(row.name)}
        className={cn("flex min-h-11 w-full items-center justify-between gap-3 border-l-2 px-3 py-2 text-left text-sm hover:bg-accent lg:min-h-0", row === current ? "border-primary bg-primary/10 font-semibold" : "border-transparent")}
      >
        <span className="min-w-0 break-words">{foodLabel(row.name)}</span>
        <span className="shrink-0 whitespace-nowrap tabular-nums text-muted-foreground">{fd(row.result.seconds)}</span>
      </button>
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 block h-0.5 bg-muted">
        <span className={cn("block h-0.5", row.fastest ? "bg-primary" : "bg-muted-foreground/50")} style={{ width: `${Math.max(2, (row.result.seconds / longest) * 100)}%` }} />
      </span>
    </li>
  );
  return (
    <Panel title={title}>
      {rows.length > 1 && (
        // on a phone: a menu, as chosen on 09/12/2026; the list is for wide screens
        <label className="block space-y-1 text-sm lg:hidden">
          <span className="text-muted-foreground">Nourriture</span>
          <select value={current.name} onChange={(e) => onPick(e.target.value)} className="h-11 w-full rounded-md border bg-background px-2 text-base [&>*]:bg-card">
            {rows.map((r) => (
              <option key={r.name} value={r.name}>
                {foodLabel(r.name)} · {fd(r.result.seconds)}
              </option>
            ))}
          </select>
        </label>
      )}
      <div aria-live="polite">
        <FoodDetail row={current} species={species} best={current === mostEffective} />
      </div>
      {rows.length > 1 && (
        <div className="hidden space-y-1 lg:block">
          <p className="text-sm text-muted-foreground">Toutes les nourritures, de la plus efficace à la moins efficace</p>
          <div className="border lg:max-h-72 lg:overflow-y-auto">
            <ul>{rows.map(item)}</ul>
          </div>
        </div>
      )}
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
  "not-tameable": "Ne s'apprivoise pas",
};

const day = (iso: string) => iso.split("-").reverse().join("/");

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
          valeurs : ni stats ni temps d'élevage ici, et elle n'entre pas encore dans la bibliothèque.
        </p>
      )}

      {method.steps.length > 0 && (
        <ol className="space-y-3">
          {method.steps.map((step, i) => (
            <li key={i} className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-3">
              <span aria-hidden="true" className={cn("grid size-9 place-items-center border border-primary text-lg font-semibold text-primary tabular-nums", PANEL_CUT)}>
                {i + 1}
              </span>
              <span className="pt-1.5">{step}</span>
            </li>
          ))}
        </ol>
      )}

      {method.watchOut && method.watchOut.length > 0 && (
        <div className="space-y-1">
          <h3 className="text-lg font-semibold">À éviter</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {method.watchOut.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {method.toConfirm && (
        <p className="text-sm font-semibold">À confirmer en jeu : la page du wiki est récente ou se contredit.</p>
      )}

      <div className="space-y-1 text-xs text-muted-foreground">
        <p>
          Écrit avec nos mots d'après le wiki d'ARK (
          {method.sources.map((src, i) => (
            <span key={src.url}>
              {i > 0 && ", "}
              <a href={src.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                {src.title}
                <span className="sr-only"> (nouvel onglet)</span>
              </a>
            </span>
          ))}
          ), lu le {day(method.consulted)}, licence CC BY-NC-SA 4.0.
        </p>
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
