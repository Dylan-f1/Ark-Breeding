import {
  DEFAULT_WEAPON_DAMAGE,
  KNOCKOUT_WEAPONS,
  OFFICIAL_TAMING_RATES,
  WEAPON_DAMAGE_MAX,
  WEAPON_DAMAGE_MIN,
  bodyParts,
  buildCatalog,
  clampWeaponDamage,
  displayedTamingFoods,
  type KnockoutMethod,
  type KnockoutWeaponId,
  knockoutCounts,
  knockoutItemCount,
  secondsUntilWakingUp,
  tamedAwake,
  totalTorpor,
  tamingRatesOf,
  tamingDisplay,
  type FoodTable,
  type TamingDisplay,
  type TamingMethod,
  type TamingRates,
  type TamingSpecies,
} from "@ark-breeding/core";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { foodRows } from "~/components/taming/food-results";
import { mixParams, mixPlan, parseMix } from "~/components/taming/mix";
import { FoodPanel, KoPanel, ManualKoPanel, MethodPanel, Notice, Unavailable, Verdict, rankRows } from "~/components/taming/panels";
import { MAX_LEVEL, TamingRail } from "~/components/taming/rail";
import { fetchCurrentTribe } from "~/lib/api";
import { publicMeta } from "~/lib/meta";
import { SITE_NAME, SITE_URL } from "~/lib/site";
import type { Route } from "./+types/taming";

const DESCRIPTION =
  "Calculateur d'apprivoisement pour ARK Survival Ascended : nourriture, durée, narcotiques, efficacité et mise KO d'une créature selon son niveau et les taux de ton serveur.";

export function meta({}: Route.MetaArgs) {
  return publicMeta({
    title: `Calculateur d'apprivoisement ARK Survival Ascended — ${SITE_NAME}`,
    description: DESCRIPTION,
    path: "/apprivoiser",
    structuredData: {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "Calculateur d'apprivoisement ARK Survival Ascended",
      url: `${SITE_URL}/apprivoiser`,
      description: DESCRIPTION,
      applicationCategory: "GameApplication",
      operatingSystem: "Tous (navigateur web)",
      inLanguage: "fr",
      isAccessibleForFree: true,
    },
  });
}


const RATE_KEYS = ["tamingSpeed", "foodDrain", "wildFoodDrain", "torporDrain"] as const;

/** The four rates in a fixed order, for the link. */
const ratesTuple = (r: TamingRates) => RATE_KEYS.map((k) => r[k]);

type DamageTexts = Partial<Record<KnockoutWeaponId, string>>;

/** A typed percentage ("187,3" or "187.3"), or null when nothing usable is typed. */
const parsePercent = (t: string | undefined) => {
  const v = Number.parseFloat((t ?? "").replace(",", "."));
  return Number.isFinite(v) ? v : null;
};

/** The weapon damages the page computes with: what is typed, brought back between 1 and 1 000 % (100 % if empty). */
function weaponDamages(texts: DamageTexts): Partial<Record<KnockoutWeaponId, number>> {
  return Object.fromEntries(KNOCKOUT_WEAPONS.map((w) => [w.id, clampWeaponDamage(parsePercent(texts[w.id]) ?? DEFAULT_WEAPON_DAMAGE)]));
}

/** Only the damages that are not 100 %, for the link: "dart:187.3,crossbow:150". */
function damagesParam(damages: Partial<Record<KnockoutWeaponId, number>>): string | null {
  const parts = KNOCKOUT_WEAPONS.flatMap((w) => {
    const v = damages[w.id];
    return v != null && v !== DEFAULT_WEAPON_DAMAGE ? [`${w.id}:${v}`] : [];
  });
  return parts.length ? parts.join(",") : null;
}

function parseDamages(text: string | null): DamageTexts {
  const out: DamageTexts = {};
  for (const part of text?.split(",") ?? []) {
    const [id, value] = part.split(":");
    const weapon = KNOCKOUT_WEAPONS.find((w) => w.id === id);
    const v = Number(value);
    if (weapon && value && Number.isFinite(v) && v >= WEAPON_DAMAGE_MIN && v <= WEAPON_DAMAGE_MAX) out[weapon.id] = percentText(v);
  }
  return out;
}

/** A percentage written the French way, with a comma. */
const percentText = (v: number) => String(v).replace(".", ",");

function parseRates(text: string | null): TamingRates | null {
  const v = text?.split(",").map(Number);
  if (!v || v.length !== RATE_KEYS.length || v.some((x) => !(x > 0) || x > 1000)) return null;
  return { ...OFFICIAL_TAMING_RATES, ...Object.fromEntries(RATE_KEYS.map((k, i) => [k, v[i]])) };
}

interface TamingEntry {
  id: string;
  label: string;
  /** ASB display name, which keys the pictures. */
  imageName: string;
  support: TamingDisplay;
  /** Only for calculable species: the others carry no number at all. */
  data: TamingSpecies | null;
  /** Steps written from the wiki, for the creatures tamed another way (D-42). */
  method: TamingMethod | null;
  /** Public species page (breeding times); null for a creature ASB does not have yet. */
  slug: string | null;
  /** Its own way of being put to sleep, instead of the weapons (EF-29). */
  knockout: KnockoutMethod | null;
}

// D-41: built at compile time (pre-rendered page). Only the catalog's species and, for those that
// can be computed, their values reach the browser: ~100 kB instead of the 1 MB of ASB files.
export async function loader() {
  const [{ ASA_SPECIES }, { DEFAULT_FOODS, TAMING_METHODS, findKnockoutMethod, findTamingMethod, findTamingSpecies }] = await Promise.all([
    import("@ark-breeding/core/species-data"),
    import("@ark-breeding/core/taming-data"),
  ]);
  const species: TamingEntry[] = buildCatalog(ASA_SPECIES).map((e) => {
    const data = findTamingSpecies(e.raw.blueprintPath);
    const method = findTamingMethod(e.id) ?? null;
    const support = tamingDisplay(data, method ?? undefined);
    const knockout = findKnockoutMethod(e.id) ?? null;
    return { id: e.id, label: e.label, imageName: e.raw.name, support, data: support === "calculable" ? data! : null, method, slug: e.slug, knockout };
  });
  // D-42: creatures out in the game that ASB does not have yet (Dragontopia): steps only; never
  // twice, once the catalog has them (our own values, D-47)
  const listed = new Set(species.map((s) => s.id));
  for (const m of TAMING_METHODS)
    if (m.notInAsb && !listed.has(m.id)) species.push({ id: m.id, label: m.name, imageName: m.name, support: "steps", data: null, method: m, slug: null, knockout: null });
  return { species, foods: DEFAULT_FOODS as FoodTable };
}


export default function Taming({ loaderData }: Route.ComponentProps) {
  const { species, foods } = loaderData;
  const [params, setParams] = useSearchParams();
  // the pre-rendered page has no query string: start from the defaults, then read the link after
  // mounting (reading it while rendering would not match the pre-rendered HTML)
  const [speciesId, setSpeciesId] = useState(() => (species.find((s) => s.label === "Rex") ?? species[0]!).id);
  const [levelText, setLevelText] = useState("150");
  const [rates, setRates] = useState<TamingRates>(OFFICIAL_TAMING_RATES);
  const [source, setSource] = useState("Taux officiels (×1)");
  const [awakeChoice, setAwakeChoice] = useState(false);
  const [elixir, setElixir] = useState(false);
  // the number chosen of the picked food (null: everything) and what completes it (null: the first other one)
  const [count, setCount] = useState<number | null>(null);
  const [filler, setFiller] = useState<string | null>(null);
  // each weapon's damage as typed; it belongs to the player's weapons, so it stays when the species changes
  const [damageTexts, setDamageTexts] = useState<DamageTexts>({});
  const [ready, setReady] = useState(false);
  const [pick, setPick] = useState<string | null>(null);

  useEffect(() => {
    const id = params.get("espece");
    if (id && species.some((s) => s.id === id)) setSpeciesId(id);
    const level = params.get("niveau");
    if (level && /^\d{1,3}$/.test(level)) setLevelText(level);
    setAwakeChoice(params.get("eveillee") === "1");
    setElixir(params.get("elixir") === "1");
    setDamageTexts(parseDamages(params.get("degats")));
    // a mix is only read for the foods of the species the page shows
    const shown = (species.find((s) => s.id === id) ?? species.find((s) => s.id === speciesId))?.data;
    const mix = shown && parseMix(params, displayedTamingFoods(shown, foods).map((f) => f.name));
    if (mix) {
      setPick(mix.food);
      setCount(mix.count);
      setFiller(mix.filler);
    }
    // rates typed by hand travel in the link and win over the tribe's
    const typed = parseRates(params.get("taux"));
    if (typed) {
      setRates(typed);
      setSource("Taux saisis ici");
    }
    setReady(true);
    // a signed-in player gets the rates of the tribe's server; a visitor keeps the official ones
    if (!typed)
      fetchCurrentTribe()
        .then((tribe) => {
          setRates(tamingRatesOf(tribe.settings));
          setSource(`Taux de la tribu « ${tribe.name} »${tribe.server ? ` (serveur ${tribe.server.name})` : ""}`);
        })
        .catch(() => {});
    // run once: the link is only read at arrival
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // never an error: an empty or out-of-range level is brought back to the nearest one the page can compute
  const level = Math.min(MAX_LEVEL, Math.max(1, Number.parseInt(levelText, 10) || 1));
  const manualRates = source === "Taux saisis ici" ? ratesTuple(rates).join(",") : null;
  const damages = useMemo(() => weaponDamages(damageTexts), [damageTexts]);
  const damagesLink = damagesParam(damages);
  const entry = species.find((s) => s.id === speciesId)!;
  const data = entry.data;
  // EF-29: a creature knocked out by hand has no weapon anywhere, in the link either
  const byHand = !!entry.knockout;

  const awake = !!data && (tamedAwake(data) || (awakeChoice && !!data.nonViolent));
  const asleep = data && !awake ? secondsUntilWakingUp(data, level, totalTorpor(data, level), rates) : 0;
  const options = useMemo(
    () => species.map((s) => ({ id: s.id, label: s.label, imageName: s.imageName, unavailable: s.support !== "calculable", steps: s.support === "steps" })),
    [species],
  );
  const rows = useMemo(
    () => (data ? rankRows(foodRows(data, foods, level, rates, { awake, sanguineElixir: elixir })) : []),
    [data, foods, level, rates, awake, elixir],
  );

  const { weakPoint, protectedParts } = useMemo(() => (data ? bodyParts(data) : { weakPoint: null, protectedParts: [] }), [data]);
  const counts = useMemo(() => {
    if (!data || awake || byHand) return [];
    const weak = weakPoint && knockoutCounts(data, level, weakPoint.multiplier, damages);
    return knockoutCounts(data, level, 1, damages).map((c, i) => ({ ...c, weakCount: weak?.[i]!.count }));
  }, [data, awake, byHand, level, weakPoint, damages]);
  // the food picked in the panel; the first of the list (the most effective) until the player picks another
  const current = rows.find((r) => r.name === pick) ?? rows[0];
  // the chosen number belongs to the picked food: never applied to another one
  const plan =
    data && current
      ? mixPlan(data, foods, level, rates, { awake, sanguineElixir: elixir }, rows, current, current.name === pick ? count : null, filler)
      : null;
  const mixLink = new URLSearchParams(plan && current ? mixParams(current.name, plan) : {}).toString();
  const resetMix = () => {
    setCount(null);
    setFiller(null);
  };

  useEffect(() => {
    if (!ready) return;
    const next: Record<string, string> = { espece: speciesId, niveau: String(level) };
    if (awakeChoice) next.eveillee = "1";
    if (elixir) next.elixir = "1";
    if (manualRates) next.taux = manualRates;
    if (damagesLink && !byHand) next.degats = damagesLink;
    Object.assign(next, Object.fromEntries(new URLSearchParams(mixLink)));
    setParams(next, { replace: true, preventScrollReset: true });
  }, [ready, speciesId, level, awakeChoice, elixir, manualRates, damagesLink, byHand, mixLink, setParams]);

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Calculateur d'apprivoisement</h1>
        <p className="text-muted-foreground">
          Dis ce que tu apprivoises et son niveau : on te dit quoi lui donner et de quoi la garder endormie.
        </p>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[16rem_minmax(0,1fr)] lg:items-start">
        <TamingRail
          species={options}
          speciesId={speciesId}
          onSpecies={(id) => {
            setSpeciesId(id);
            setPick(null);
            resetMix();
          }}
          levelText={levelText}
          onLevelText={setLevelText}
          level={level}
          rates={rates}
          source={source}
          onRates={(r, label) => {
            setRates(r);
            setSource(label);
          }}
          canAwake={!!data && !!data.nonViolent && !!data.violent}
          awakeChoice={awakeChoice}
          awake={awake}
          onAwake={setAwakeChoice}
          elixir={elixir}
          onElixir={setElixir}
        />

        <div className="space-y-4">
          {entry.support === "calculable" && data && current && plan ? (
            <>
              {awake ? (
                <Notice>Pas de KO : la créature reste éveillée, donne-lui la nourriture jusqu'à la fin de la jauge.</Notice>
              ) : (
                <Verdict result={plan.result} asleep={asleep} byHand={byHand} />
              )}
              <div className={`grid grid-cols-[minmax(0,1fr)] gap-4 ${awake ? "" : "xl:grid-cols-2 xl:items-start"}`}>
                <FoodPanel
                  rows={rows}
                  current={current}
                  onPick={(name) => {
                    setPick(name);
                    resetMix();
                  }}
                  species={data}
                  title={awake ? "Nourriture (apprivoisement éveillé)" : "Nourriture"}
                  plan={plan}
                  onCount={(chosen) => {
                    // pinned: the ranking moves with the level and the rates
                    setPick(current.name);
                    setCount(chosen);
                    if (chosen === null) setFiller(null);
                  }}
                  onFiller={(name) => {
                    setPick(current.name);
                    setFiller(name);
                  }}
                />
                {!awake &&
                  (entry.knockout ? (
                    // the number follows the level only, not the taming speed
                    <ManualKoPanel method={entry.knockout} count={knockoutItemCount(data, level, entry.knockout.item)} />
                  ) : (
                    <KoPanel
                      counts={counts}
                      weakPoint={weakPoint}
                      protectedParts={protectedParts}
                      damageTexts={damageTexts}
                      onDamageText={(id, text) => setDamageTexts((t) => ({ ...t, [id]: text }))}
                      onDamageBlur={(id) => setDamageTexts((t) => ({ ...t, [id]: percentText(damages[id] ?? DEFAULT_WEAPON_DAMAGE) }))}
                      torpor={totalTorpor(data, level)}
                      asleep={asleep}
                    />
                  ))}
              </div>
            </>
          ) : entry.method ? (
            <MethodPanel method={entry.method} label={entry.label} imageName={entry.imageName} speciesSlug={entry.slug} />
          ) : (
            <Unavailable special={entry.support === "special"} label={entry.label} imageName={entry.imageName} />
          )}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        {data?.foodsSource ?? "Calculs tirés d'ARK Smart Breeding (licence MIT) et relus sur le wiki d'ARK."}{" "}
        Une seule croquette est listée : la plus basse qui donne à l'espèce sa pleine affinité.
      </p>
    </div>
  );
}

