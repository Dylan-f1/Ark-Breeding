import {
  OFFICIAL_TAMING_RATES,
  buildCatalog,
  secondsUntilWakingUp,
  tamedAwake,
  totalTorpor,
  tamingRatesOf,
  tamingSupport,
  type FoodTable,
  type TamingRates,
  type TamingSpecies,
  type TamingSupport,
} from "@ark-breeding/core";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { FoodPicker, foodRows } from "~/components/taming/food-results";
import { Knockout } from "~/components/taming/knockout";
import { TamingForm } from "~/components/taming/taming-form";
import { fetchCurrentTribe } from "~/lib/api";
import { SITE_URL } from "~/lib/site";
import type { Route } from "./+types/taming";

const DESCRIPTION =
  "Calculateur d'apprivoisement pour ARK Survival Ascended : nourriture, durée, narcotiques, efficacité et mise KO d'une créature selon son niveau et les taux de ton serveur.";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Calculateur d'apprivoisement ARK Survival Ascended — Ark-breeding" },
    { name: "description", content: DESCRIPTION },
    { tagName: "link", rel: "canonical", href: `${SITE_URL}/apprivoiser` },
  ];
}

const MAX_LEVEL = 600;

const RATE_KEYS = ["tamingSpeed", "foodDrain", "wildFoodDrain", "torporDrain"] as const;

/** The four rates in a fixed order, for the link. */
const ratesTuple = (r: TamingRates) => RATE_KEYS.map((k) => r[k]);

function parseRates(text: string | null): TamingRates | null {
  const v = text?.split(",").map(Number);
  if (!v || v.length !== RATE_KEYS.length || v.some((x) => !(x > 0) || x > 1000)) return null;
  return { ...OFFICIAL_TAMING_RATES, ...Object.fromEntries(RATE_KEYS.map((k, i) => [k, v[i]])) };
}

interface TamingEntry {
  id: string;
  label: string;
  support: TamingSupport;
  /** Only for calculable species: the others carry no number at all. */
  data: TamingSpecies | null;
}

// D-41: built at compile time (pre-rendered page). Only the catalog's species and, for those that
// can be computed, their values reach the browser: ~100 kB instead of the 1 MB of ASB files.
export async function loader() {
  const [{ ASA_SPECIES }, { DEFAULT_FOODS, findTamingSpecies }] = await Promise.all([
    import("@ark-breeding/core/species-data"),
    import("@ark-breeding/core/taming-data"),
  ]);
  const species: TamingEntry[] = buildCatalog(ASA_SPECIES).map((e) => {
    const data = findTamingSpecies(e.raw.blueprintPath);
    const support = data ? tamingSupport(data) : "missing";
    return { id: e.id, label: e.label, support, data: support === "calculable" ? data! : null };
  });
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
  const [weapon, setWeapon] = useState<string | null>(null);
  const [aimed, setAimed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const id = params.get("espece");
    if (id && species.some((s) => s.id === id)) setSpeciesId(id);
    const level = params.get("niveau");
    if (level && /^\d{1,3}$/.test(level)) setLevelText(level);
    setAwakeChoice(params.get("eveillee") === "1");
    setElixir(params.get("elixir") === "1");
    setWeapon(params.get("arme"));
    setAimed(params.get("viser") === "1");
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

  const typedLevel = Number.parseInt(levelText, 10);
  const noLevel = !(typedLevel >= 1);
  const levelProblem = noLevel ? "Entre un niveau entre 1 et 600." : typedLevel > MAX_LEVEL ? `Le niveau maximum est ${MAX_LEVEL}.` : null;
  const level = Math.min(MAX_LEVEL, Math.max(1, typedLevel || 1));
  const manualRates = source === "Taux saisis ici" ? ratesTuple(rates).join(",") : null;
  useEffect(() => {
    if (!ready) return;
    const next: Record<string, string> = { espece: speciesId, niveau: String(level) };
    if (awakeChoice) next.eveillee = "1";
    if (elixir) next.elixir = "1";
    if (weapon) next.arme = weapon;
    if (aimed) next.viser = "1";
    if (manualRates) next.taux = manualRates;
    setParams(next, { replace: true, preventScrollReset: true });
  }, [ready, speciesId, level, awakeChoice, elixir, weapon, aimed, manualRates, setParams]);

  const entry = species.find((s) => s.id === speciesId)!;
  const data = entry.data;
  const awake = !!data && (tamedAwake(data) || (awakeChoice && !!data.nonViolent));
  const asleep = data && !awake ? secondsUntilWakingUp(data, level, totalTorpor(data, level), rates) : 0;
  const options = useMemo(() => species.map((s) => ({ id: s.id, label: s.label, unavailable: s.support !== "calculable" })), [species]);
  const rows = useMemo(
    () => (data ? foodRows(data, foods, level, rates, { awake, sanguineElixir: elixir }) : []),
    [data, foods, level, rates, awake, elixir],
  );

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Calculateur d'apprivoisement</h1>
        <p className="text-muted-foreground">
          Nourriture, durée, narcotiques et nombre de coups pour la mise KO, selon le niveau de la créature et les taux de ton
          serveur.
        </p>
      </div>

      <TamingForm
        species={options}
        speciesId={speciesId}
        onSpecies={setSpeciesId}
        levelText={levelText}
        onLevelText={setLevelText}
        rates={rates}
        source={source}
        onRates={(r, label) => {
          setRates(r);
          setSource(label);
        }}
        canAwake={!!data && !!data.nonViolent && !!data.violent}
        awakeChoice={awakeChoice}
        onAwake={setAwakeChoice}
        elixir={elixir}
        onElixir={setElixir}
      />

      {levelProblem && (
        <p role="alert" className="text-sm text-mut">
          {levelProblem}
        </p>
      )}

      {noLevel && entry.support === "calculable" ? null : entry.support === "calculable" && data ? (
        <>
          <section className="space-y-3" aria-labelledby="nourriture">
            <h2 id="nourriture" className="text-xl font-semibold">
              {awake ? "Nourriture (apprivoisement éveillé)" : "Nourriture et narcotiques"}
            </h2>
            {awake && (
              <p className="text-sm text-muted-foreground">
                Pas de KO : la créature reste éveillée, donne-lui la nourriture jusqu'à la fin de la jauge.
              </p>
            )}
            <FoodPicker rows={rows} species={data} awake={awake} asleep={asleep} />
          </section>

          {!awake && <Knockout species={data} level={level} rates={rates} weapon={weapon} onWeapon={setWeapon} aimed={aimed} onAimed={setAimed} />}
        </>
      ) : (
        <Unavailable support={entry.support} label={entry.label} />
      )}

      <p className="text-xs text-muted-foreground">
        Valeurs et formules d'ARK Smart Breeding (licence MIT), contrôlées sur les tableaux du wiki d'ARK. Les durées de kibble
        restent à confirmer en jeu.
      </p>
    </div>
  );
}

/** F7: no figure for a species without reliable values. */
function Unavailable({ support, label }: { support: TamingSupport; label: string }) {
  return (
    <div role="status" className="space-y-2 border border-dashed p-4 text-sm">
      <p className="font-medium">{label} : pas de calcul pour l'instant.</p>
      <p className="text-muted-foreground">
        {support === "special"
          ? "Cette créature ne s'apprivoise ni en la mettant KO ni en la nourrissant éveillée : sa méthode est propre à l'espèce (un œuf à voler, par exemple)."
          : "Les valeurs de cette créature manquent encore dans nos données, et la page n'affiche pas de chiffre inventé."}
      </p>
      <p>
        <a
          href={`https://ark.wiki.gg/wiki/Special:Search?search=${encodeURIComponent(label)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline underline-offset-4"
        >
          Voir la méthode sur le wiki d'ARK<span className="sr-only"> (nouvel onglet)</span>
        </a>
      </p>
    </div>
  );
}
