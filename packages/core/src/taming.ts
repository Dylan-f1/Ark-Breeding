// Taming calculator (D-41). Ported from ARK Smart Breeding (MIT, cadon/ARKStatsExtractor,
// ARKBreedingStats/Taming.cs and Values.GetTamingFood). Pure functions, no data: the species
// values come from `taming-data.ts`, a separate entry point so the library never loads them.

/** The game multiplies every taming gain by 4, on top of the server's TamingSpeedMultiplier. */
export const HARD_CODED_TAMING_MULTIPLIER = 4;

/** One food, as ASB stores it: affinity, food value, quantity fed at once, "not confirmed" (`u`, ignored by the site). */
export interface TamingFood {
  a: number;
  f: number;
  q?: number;
  u?: boolean;
}

/** A species as stored in data/taming-asa.json (see scripts/build-species.mjs). */
export interface TamingSpecies {
  blueprintPath: string;
  name: string;
  violent?: boolean;
  nonViolent?: boolean;
  tamingIneffectiveness?: number;
  affinityNeeded0?: number;
  affinityIncreasePL?: number;
  torporDepletionPS0?: number;
  foodConsumptionBase?: number;
  foodConsumptionMult?: number;
  wakeAffinityMult?: number;
  wakeFoodDeplMult?: number;
  /** [base value, increase per wild level] of the Torpidity stat. */
  torpor?: number[];
  boneDamageAdjusters?: Record<string, number>;
  immobilizedBy?: string[];
  eats?: string[];
  specialFoodValues?: Record<string, TamingFood>;
}

/** The server settings that change taming (Game.ini names in the comments). */
export interface TamingRates {
  /** TamingSpeedMultiplier */
  tamingSpeed: number;
  /** DinoCharacterFoodDrainMultiplier */
  foodDrain: number;
  /** WildDinoCharacterFoodDrainMultiplier */
  wildFoodDrain: number;
  /** WildDinoTorporDrainMultiplier */
  torporDrain: number;
}

export const OFFICIAL_TAMING_RATES: TamingRates = { tamingSpeed: 1, foodDrain: 1, wildFoodDrain: 1, torporDrain: 1 };

export type FoodTable = Readonly<Record<string, TamingFood>>;

/**
 * How a species can be tamed on this site:
 * - `calculable`: all the values are known;
 * - `special`: neither knocked out nor fed awake (wyverns, rock drakes…): explained, never computed;
 * - `missing`: ASB has no food list or no values for it yet.
 */
export type TamingSupport = "calculable" | "special" | "missing";

export function tamingSupport(species: TamingSpecies): TamingSupport {
  if (!species.violent && !species.nonViolent) return "special";
  const hasValues =
    species.affinityNeeded0 != null &&
    species.affinityIncreasePL != null &&
    species.foodConsumptionBase != null &&
    species.foodConsumptionMult != null &&
    species.tamingIneffectiveness != null &&
    species.torpor?.length === 2;
  return hasValues && species.eats?.length ? "calculable" : "missing";
}

/**
 * How a creature is obtained when it is not knocked out and fed (D-42): the steps are written by
 * hand from the ARK wiki (see `taming-methods.ts`), never computed.
 */
export type TamingMethodKind = "egg" | "minigame" | "offering" | "passive" | "altar" | "evolution" | "not-tameable";

export interface TamingMethodSource {
  /** Page title, shown as the link text. */
  title: string;
  url: string;
}

export interface TamingMethod {
  /** Species id of the catalog (blueprint class, see speciesIdFromBlueprint). */
  id: string;
  /** English name, as in the game, ASB and the wiki. */
  name: string;
  kind: TamingMethodKind;
  /** One sentence: what makes this taming different. */
  summary: string;
  /** What to do, in order. Empty only for a creature that cannot be tamed. */
  steps: string[];
  /** Traps to avoid. */
  watchOut?: string[];
  /** Written from a recent or contradictory wiki page: to check in game before trusting it. */
  toConfirm: boolean;
  sources: TamingMethodSource[];
  /** Day the sources were read (YYYY-MM-DD). */
  consulted: string;
  /**
   * The creature is out in the game but ARK Smart Breeding has no values for it yet: it is shown on
   * the taming page only, not in the library (no stats to extract, no breeding times).
   */
  notInAsb?: { dlc: string; released: string };
}

/**
 * What the taming page shows for a species. A hand-written method wins over ASB's values: ASB
 * marks some mini-game tames (Umbra, Lumina…) as fed awake, which would give wrong numbers.
 */
export type TamingDisplay = TamingSupport | "steps";

export function tamingDisplay(species: TamingSpecies | undefined, method: TamingMethod | undefined): TamingDisplay {
  if (method) return "steps";
  return species ? tamingSupport(species) : "missing";
}

/**
 * ASB leaves `tamingIneffectiveness` at 0 for some species that were never measured: the
 * effectiveness would then read 100 % whatever the food, so it is not shown for them.
 */
export const hasTrustedEffectiveness = (species: TamingSpecies) => (species.tamingIneffectiveness ?? 0) > 0;

/** Values.GetTamingFood: the species' own value, else the default one if the species eats it. */
export function findFood(species: TamingSpecies, defaults: FoodTable, name: string): TamingFood | null {
  const special = species.specialFoodValues?.[name];
  if (special) return special;
  return species.eats?.includes(name) ? (defaults[name] ?? null) : null;
}

/** Foods the species eats while being tamed, with their values (those ASB has no value for are left out). */
export function tamingFoods(species: TamingSpecies, defaults: FoodTable): { name: string; food: TamingFood }[] {
  const list = new Set([...(species.eats ?? []), ...Object.keys(species.specialFoodValues ?? {})]);
  return [...list].flatMap((name) => {
    const food = findFood(species, defaults, name);
    return food ? [{ name, food }] : [];
  });
}

/** The kibble tiers of ASA, from the lowest to the highest (D-44). The plain "Kibble" and the "Augmented" ones are not tiers. */
export const KIBBLE_TIERS = ["Basic Kibble", "Simple Kibble", "Regular Kibble", "Superior Kibble", "Exceptional Kibble", "Extraordinary Kibble"] as const;

/**
 * The only kibble worth showing (D-44): the lowest tier that gives the species its full affinity, so
 * a Rex gets the Exceptional Kibble (the tiers below give it 16 instead of 400). Null if it eats no kibble tier.
 */
export function preferredKibble(species: TamingSpecies, defaults: FoodTable): { name: string; food: TamingFood } | null {
  const tiers = KIBBLE_TIERS.flatMap((name) => {
    const food = findFood(species, defaults, name);
    return food ? [{ name, food }] : [];
  });
  if (tiers.length === 0) return null;
  const best = Math.max(...tiers.map((t) => t.food.a));
  return tiers.find((t) => t.food.a === best) ?? null;
}

/** The foods to show: every food that is not a kibble, plus the preferred kibble (D-44). */
export function displayedTamingFoods(species: TamingSpecies, defaults: FoodTable): { name: string; food: TamingFood }[] {
  const kibble = preferredKibble(species, defaults);
  return [...tamingFoods(species, defaults).filter(({ name }) => !/kibble/i.test(name)), ...(kibble ? [kibble] : [])];
}

/** Torpor lost per second by a wild creature of this level (exponential fit, as ASB). */
export function torporDepletionPerSecond(ps0: number, level: number, torporDrain: number): number {
  if (!(ps0 > 0)) return 0;
  return (ps0 + Math.pow(level - 1, 0.800403041) / (22.39671632 / ps0)) * torporDrain;
}

/** Torpor of a wild creature of this level: what must be filled up to knock it out. */
export function totalTorpor(species: TamingSpecies, level: number): number {
  const [base = 0, perLevel = 0] = species.torpor ?? [];
  return base * (1 + perLevel * (level - 1));
}

export interface TamingOptions {
  /** Tamed awake (passive taming, no knock-out). */
  awake?: boolean;
  /** Sanguine Elixir: the affinity needed is 30 % lower. */
  sanguineElixir?: boolean;
}

/**
 * Tamed awake: the species cannot be knocked out for taming. (ASB also takes the awake path for the
 * few species that allow both; here those are knocked out unless the caller asks for `awake`.)
 */
export const tamedAwake = (species: TamingSpecies) => !!species.nonViolent && !species.violent;

export interface FoodResult {
  /** Pieces of this food (one piece = `quantity` items when the food is fed in groups). */
  pieces: number;
  quantity: number;
  /** Time to eat them, in seconds. */
  seconds: number;
  /** Torpor to add on top of the creature's own, to keep it asleep (knock-out taming). */
  torporNeeded: number;
  narcoberries: number;
  ascerbicMushrooms: number;
  narcotics: number;
  bioToxins: number;
  /** Taming effectiveness, 0 to 1. */
  effectiveness: number;
  /** Bonus levels: floor(level × effectiveness / 2). */
  bonusLevels: number;
  /** Food points the creature has to lose before it eats the last piece. */
  hunger: number;
}

/** What it takes to tame a creature of this level with one kind of food; null if it cannot eat it. */
export function tameWithFood(
  species: TamingSpecies,
  defaults: FoodTable,
  level: number,
  foodName: string,
  rates: TamingRates = OFFICIAL_TAMING_RATES,
  { awake = false, sanguineElixir = false }: TamingOptions = {},
): FoodResult | null {
  if (tamingSupport(species) !== "calculable") return null;
  const food = findFood(species, defaults, foodName);
  if (!food) return null;

  const affinityNeeded = (species.affinityNeeded0! + species.affinityIncreasePL! * level) * (sanguineElixir ? 0.7 : 1);
  const quantity = food.q ?? 1;
  let foodAffinity = food.a * quantity;
  let foodValue = food.f;
  if (awake) {
    foodAffinity *= species.wakeAffinityMult ?? 1;
    foodValue *= species.wakeFoodDeplMult ?? 1;
  }
  foodAffinity *= rates.tamingSpeed * HARD_CODED_TAMING_MULTIPLIER;
  if (!(foodAffinity > 0 && foodValue > 0)) return null;

  const pieces = Math.ceil(affinityNeeded / foodAffinity);
  // the Mantis eats every 3 minutes, whatever its level
  const seconds =
    species.name === "Mantis"
      ? pieces * 180
      : Math.ceil(
          (pieces * foodValue) /
            (species.foodConsumptionBase! * species.foodConsumptionMult! * rates.foodDrain * rates.wildFoodDrain),
        );
  // 1 / (1 + ineffectiveness × pieces / affinity), https://forums.unrealengine.com (taming parameters)
  const effectiveness = Math.max(0, 1 / (1 + species.tamingIneffectiveness! * (pieces / foodAffinity)));

  const depletion = awake ? 0 : torporDepletionPerSecond(species.torporDepletionPS0 ?? 0, level, rates.torporDrain);
  const torporNeeded = awake ? 0 : Math.max(0, depletion * seconds - totalTorpor(species, level));
  return {
    pieces,
    quantity,
    seconds,
    torporNeeded,
    narcoberries: Math.ceil(torporNeeded / (7.5 + 3 * depletion)),
    ascerbicMushrooms: Math.ceil(torporNeeded / (25 + 3 * depletion)),
    narcotics: Math.ceil(torporNeeded / (40 + 8 * depletion)),
    bioToxins: Math.ceil(torporNeeded / (80 + 16 * depletion)),
    effectiveness,
    bonusLevels: Math.floor((level * effectiveness) / 2),
    hunger: pieces * food.f,
  };
}

/** Seconds before a knocked-out creature wakes up, from a given amount of torpor. */
export function secondsUntilWakingUp(species: TamingSpecies, level: number, torpor: number, rates: TamingRates): number {
  const depletion = torporDepletionPerSecond(species.torporDepletionPS0 ?? 0, level, rates.torporDrain);
  return depletion > 0 ? Math.floor(torpor / depletion) : 0;
}

/** Torpor one hit or shot adds, before the species' body-part multiplier (ASB KnockoutInfo). */
export const KNOCKOUT_WEAPONS = [
  { id: "harpoon", label: "Harpon (carreaux tranquillisants)", torpor: 306 },
  { id: "shocking-dart", label: "Fléchette améliorée (fusil à canon long)", torpor: 442 },
  { id: "dart", label: "Fléchette tranquillisante (fusil à canon long)", torpor: 221 },
  { id: "prod", label: "Aiguillon électrique", torpor: 226 },
  { id: "crossbow", label: "Arbalète", torpor: 157.5 },
  { id: "bow", label: "Arc", torpor: 90 },
  { id: "slingshot", label: "Fronde", torpor: 24.5 },
  { id: "club", label: "Massue en bois", torpor: 10 },
] as const;

/** Hits or shots needed to knock a creature out; `damageMultiplier` is the body part's (1 = no bonus). */
export function knockoutCounts(species: TamingSpecies, level: number, damageMultiplier = 1) {
  const torpor = totalTorpor(species, level);
  return KNOCKOUT_WEAPONS.map((w) => ({ ...w, count: Math.ceil(torpor / (w.torpor * damageMultiplier)) }));
}
