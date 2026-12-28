// Taming calculator (D-41). Ported from ARK Smart Breeding (MIT, cadon/ARKStatsExtractor,
// ARKBreedingStats/Taming.cs and Values.GetTamingFood). Pure functions, no data: the species
// values come from `taming-data.ts`, a separate entry point so the library never loads them.

import type { SpeciesPicture } from "./catalog";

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
  /** D-41: the food list is not ASB's for this species and has not been checked in game (see own-taming.ts). */
  foodsToConfirm?: boolean;
  /** With `foodsToConfirm`: where the list comes from, in French, shown under the calculator. */
  foodsSource?: string;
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
export type TamingMethodKind = "egg" | "minigame" | "offering" | "passive" | "altar" | "evolution" | "boss" | "not-tameable";

/** What a boss asks and gives, per difficulty (the Drathorak), in French as shown. */
export interface BossTribute {
  rows: {
    difficulty: "Gamma" | "Bêta" | "Alpha";
    playerLevel: number;
    items: string[];
    /** Chance of receiving the tamed creature after a win, in %. */
    chance: number;
  }[];
  /** Short sentence under the table. */
  note?: string;
}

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
   * The creature is out in the game but ARK Smart Breeding has no values for it yet: it has its steps
   * on the taming page and a public page with no stat (D-46), and stays out of the library (no stats to
   * extract, no breeding times). `breedingUnknown`: nobody knows yet whether it breeds (a boss).
   */
  notInAsb?: { dlc: string; released: string; breedingUnknown?: boolean };
  /** Tribute and drop chance of a boss to beat. */
  tribute?: BossTribute;
  /** Picture of the creature for its public page, when it has no coloured render (D-48). */
  image?: SpeciesPicture;
  /** Things to give to the creature that its steps name (English names of ASB and the wiki, as food keys). */
  items?: string[];
  /** Short sentence in French shown under these items, or instead of them when there is nothing else to give. */
  itemsNote?: string;
}

/**
 * A species that is fed like the others once asleep, but that the usual weapons cannot knock out
 * (EF-29, see own-taming.ts). Not a TamingMethod: that would replace the food calculation.
 */
export interface KnockoutMethod {
  /** Species id of the catalog. */
  id: string;
  name: string;
  summary: string;
  steps: string[];
  watchOut: string[];
  sources: TamingMethodSource[];
  /** Day the sources were read (YYYY-MM-DD). */
  consulted: string;
  /** What puts the creature to sleep, and the torpor one of them adds. */
  item: { name: string; torpor: number };
}

/** Items needed to fill the whole torpor of a creature of this level, the bare minimum. */
export function knockoutItemCount(species: TamingSpecies, level: number, item: KnockoutMethod["item"]): number {
  // the margin keeps an exact multiple from being rounded up by the floating point
  return Math.ceil(totalTorpor(species, level) / item.torpor - 1e-9);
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

/** How a taming goes, whatever the foods it is made of. */
export interface TamedResult {
  /** Time to eat everything, in seconds. */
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
  /** Level of the creature once tamed: wild level + bonus levels (see tamedLevel). */
  tamedLevel: number;
  /** Food points the creature has to lose before it eats the last piece. */
  hunger: number;
}

/** One food of a mix, as fed. */
export interface FedFood {
  name: string;
  /** Pieces of this food (one piece = `quantity` items when the food is fed in groups). */
  pieces: number;
  quantity: number;
}

export interface FoodResult extends TamedResult, Omit<FedFood, "name"> {}

export interface MixResult extends TamedResult {
  /** In the order they are fed. */
  foods: FedFood[];
}

/** A food of a mix, and how many pieces of it at most. */
export interface FoodPortion {
  name: string;
  /** Ignored for the last food of the list, which fills whatever is left. */
  max?: number;
}

/**
 * Foods fed one after the other, each up to its maximum, the last one without limit (ported from
 * ASB, Taming.TamingTimes). Null if the list is empty or the species cannot eat one of them.
 */
export function tameWithFoods(
  species: TamingSpecies,
  defaults: FoodTable,
  level: number,
  portions: readonly FoodPortion[],
  rates: TamingRates = OFFICIAL_TAMING_RATES,
  { awake = false, sanguineElixir = false }: TamingOptions = {},
): MixResult | null {
  if (tamingSupport(species) !== "calculable" || portions.length === 0) return null;

  const affinityNeeded = (species.affinityNeeded0! + species.affinityIncreasePL! * level) * (sanguineElixir ? 0.7 : 1);
  const consumption = species.foodConsumptionBase! * species.foodConsumptionMult! * rates.foodDrain * rates.wildFoodDrain;
  let affinityLeft = affinityNeeded;
  let seconds = 0;
  let hunger = 0;
  // sum of pieces / affinity of a piece, what the effectiveness is lost on
  let ineffectiveFeeding = 0;
  const foods: FedFood[] = [];
  for (const [i, { name, max }] of portions.entries()) {
    const food = findFood(species, defaults, name);
    if (!food) return null;
    const quantity = food.q ?? 1;
    let foodAffinity = food.a * quantity;
    let foodValue = food.f;
    if (awake) {
      foodAffinity *= species.wakeAffinityMult ?? 1;
      foodValue *= species.wakeFoodDeplMult ?? 1;
    }
    foodAffinity *= rates.tamingSpeed * HARD_CODED_TAMING_MULTIPLIER;
    if (!(foodAffinity > 0 && foodValue > 0)) return null;

    const limit = i === portions.length - 1 ? undefined : max;
    const pieces = Math.min(Math.ceil(affinityLeft / foodAffinity), limit ?? Infinity);
    affinityLeft -= pieces * foodAffinity;
    // a limited food that fills the whole affinity can leave a floating-point crumb behind, which
    // the next food would round up to one piece
    if (limit !== undefined && affinityLeft <= affinityNeeded * 1e-9) affinityLeft = 0;
    // the Mantis eats every 3 minutes, whatever its level
    seconds += species.name === "Mantis" ? pieces * 180 : Math.ceil((pieces * foodValue) / consumption);
    ineffectiveFeeding += pieces / foodAffinity;
    hunger += pieces * food.f;
    foods.push({ name, pieces, quantity });
  }

  // 1 / (1 + ineffectiveness × pieces / affinity), https://forums.unrealengine.com (taming parameters)
  const effectiveness = Math.max(0, 1 / (1 + species.tamingIneffectiveness! * ineffectiveFeeding));
  const depletion = awake ? 0 : torporDepletionPerSecond(species.torporDepletionPS0 ?? 0, level, rates.torporDrain);
  const torporNeeded = awake ? 0 : Math.max(0, depletion * seconds - totalTorpor(species, level));
  return {
    foods,
    seconds,
    torporNeeded,
    narcoberries: Math.ceil(torporNeeded / (7.5 + 3 * depletion)),
    ascerbicMushrooms: Math.ceil(torporNeeded / (25 + 3 * depletion)),
    narcotics: Math.ceil(torporNeeded / (40 + 8 * depletion)),
    bioToxins: Math.ceil(torporNeeded / (80 + 16 * depletion)),
    effectiveness,
    bonusLevels: bonusLevels(level, effectiveness),
    tamedLevel: tamedLevel(level, effectiveness),
    hunger,
  };
}

/** What it takes to tame a creature of this level with one kind of food; null if it cannot eat it. */
export function tameWithFood(
  species: TamingSpecies,
  defaults: FoodTable,
  level: number,
  foodName: string,
  rates: TamingRates = OFFICIAL_TAMING_RATES,
  options: TamingOptions = {},
): FoodResult | null {
  const mix = tameWithFoods(species, defaults, level, [{ name: foodName }], rates, options);
  if (!mix) return null;
  const { foods, ...result } = mix;
  const { pieces, quantity } = foods[0]!;
  return { pieces, quantity, ...result };
}

/** Levels the game adds when the taming ends: half the wild level at 100 % effectiveness, rounded down. */
export function bonusLevels(wildLevel: number, effectiveness: number): number {
  return Math.floor((wildLevel * Math.min(1, Math.max(0, effectiveness))) / 2);
}

/** Level the creature has once tamed: a level 150 tamed at 100 % comes out level 225. */
export function tamedLevel(wildLevel: number, effectiveness: number): number {
  return wildLevel + bonusLevels(wildLevel, effectiveness);
}

/** Seconds before a knocked-out creature wakes up, from a given amount of torpor. */
export function secondsUntilWakingUp(species: TamingSpecies, level: number, torpor: number, rates: TamingRates): number {
  const depletion = torporDepletionPerSecond(species.torporDepletionPS0 ?? 0, level, rates.torporDrain);
  return depletion > 0 ? Math.floor(torpor / depletion) : 0;
}

// Body parts, told from the bone names of `boneDamageAdjusters`. The labels live here only: `label`
// names a weak point, `target` and `pronoun` build the warning about a protected part. When two parts
// give the same bonus, the first of the list wins (the neck often has the value of the head).
const BODY_PARTS = [
  { bones: /head|jaw|muzzle|snout/i, label: "Tête", protectable: { target: "la tête", pronoun: "elle" } },
  { bones: /eye/i, label: "Yeux" },
  { bones: /bait/i, label: "Leurre" },
  { bones: /gill/i, label: "Branchies" },
  { bones: /tail/i, label: "Queue" },
  { bones: /neck/i, label: "Cou" },
  { bones: /spine/i, label: "Dos", protectable: { target: "le dos", pronoun: "il" } },
  { bones: /body/i, label: "Tronc", protectable: { target: "le tronc", pronoun: "il" } },
] as const;

/** A bone whose name says nothing: no body part is ever guessed. */
const UNKNOWN_PART = "Point faible";

export interface WeakPoint {
  /** French name of the body part, or "Point faible" for a bone that cannot be named. */
  label: string;
  multiplier: number;
}

export interface ProtectedPart {
  /** "la tête", "le dos" or "le tronc". */
  target: string;
  pronoun: "elle" | "il";
  /** Share of the torpor it takes, below 1. */
  multiplier: number;
}

/**
 * Where a hit adds the most torpor (null if nowhere adds more than elsewhere), and the parts not to
 * aim at. A part is protected only if all its bones are: one of them at ×1 or more is worth aiming.
 */
export function bodyParts(species: TamingSpecies): { weakPoint: WeakPoint | null; protectedParts: ProtectedPart[] } {
  const bones = Object.entries(species.boneDamageAdjusters ?? {});
  const best = Math.max(1, ...bones.map(([, multiplier]) => multiplier));
  const part = BODY_PARTS.find((p) => bones.some(([bone, m]) => m === best && p.bones.test(bone)));
  const protectedParts = BODY_PARTS.flatMap((p) => {
    if (!("protectable" in p)) return [];
    const values = bones.filter(([bone]) => p.bones.test(bone)).map(([, m]) => m);
    // the highest of them: the most one can get by aiming there
    return values.length > 0 && values.every((m) => m < 1) ? [{ ...p.protectable, multiplier: Math.max(...values) }] : [];
  });
  return { weakPoint: best > 1 ? { label: part?.label ?? UNKNOWN_PART, multiplier: best } : null, protectedParts };
}

/**
 * Torpor one hit or shot adds at 100 % weapon damage, before the species' body-part multiplier (ASB
 * KnockoutInfo). `of` completes "Dégâts …" in the field label. `scalesWithDamage`: the torpor follows
 * the weapon's damage percentage (a crafted weapon of 150 % adds 1.5 times the torpor); true for every
 * weapon here, kept per weapon so that one found fixed in game can be switched off alone.
 */
export const KNOCKOUT_WEAPONS = [
  { id: "harpoon", label: "Harpon (carreaux tranquillisants)", of: "du harpon", torpor: 306, scalesWithDamage: true },
  { id: "shocking-dart", label: "Fléchette améliorée (fusil à canon long)", of: "du fusil à canon long (fléchette améliorée)", torpor: 442, scalesWithDamage: true },
  { id: "dart", label: "Fléchette tranquillisante (fusil à canon long)", of: "du fusil à canon long (fléchette tranquillisante)", torpor: 221, scalesWithDamage: true },
  { id: "prod", label: "Aiguillon électrique", of: "de l'aiguillon électrique", torpor: 226, scalesWithDamage: true },
  { id: "crossbow", label: "Arbalète", of: "de l'arbalète", torpor: 157.5, scalesWithDamage: true },
  { id: "bow", label: "Arc", of: "de l'arc", torpor: 90, scalesWithDamage: true },
  { id: "slingshot", label: "Fronde", of: "de la fronde", torpor: 24.5, scalesWithDamage: true },
  { id: "club", label: "Massue en bois", of: "de la massue", torpor: 10, scalesWithDamage: true },
] as const;

export type KnockoutWeaponId = (typeof KNOCKOUT_WEAPONS)[number]["id"];

/** Weapon damage the player can type, in percent (100 = a weapon with no bonus). */
export const WEAPON_DAMAGE_MIN = 1;
export const WEAPON_DAMAGE_MAX = 1000;
export const DEFAULT_WEAPON_DAMAGE = 100;

/** A damage percentage brought back between the bounds; anything that is not a number gives 100 %. */
export function clampWeaponDamage(percent: number): number {
  if (!Number.isFinite(percent)) return DEFAULT_WEAPON_DAMAGE;
  return Math.min(WEAPON_DAMAGE_MAX, Math.max(WEAPON_DAMAGE_MIN, percent));
}

/**
 * Hits or shots needed to knock a creature out. `damageMultiplier` is the body part's (1 = no bonus);
 * `weaponDamage` gives each weapon's damage in percent (missing = 100 %): torpor per hit × percent / 100.
 */
export function knockoutCounts(
  species: TamingSpecies,
  level: number,
  damageMultiplier = 1,
  weaponDamage: Partial<Record<KnockoutWeaponId, number>> = {},
) {
  const torpor = totalTorpor(species, level);
  return KNOCKOUT_WEAPONS.map((w) => {
    const damage = w.scalesWithDamage ? clampWeaponDamage(weaponDamage[w.id] ?? DEFAULT_WEAPON_DAMAGE) : DEFAULT_WEAPON_DAMAGE;
    return { ...w, damage, count: Math.ceil(torpor / (w.torpor * damageMultiplier * (damage / 100))) };
  });
}
