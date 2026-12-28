// Builds data/species-asa.json from ARK Smart Breeding (MIT, github.com/cadon/ARKStatsExtractor).
//
// ASB ships ASE values (values.json) plus an ASA override file (ASA-values.json) that lists
// every ASA blueprint and only the properties that differ. ASB merges them in
// Species.LoadOverrides(); this script reproduces that merge and keeps what the site needs.
//
// Usage: node scripts/build-species.mjs [git ref, default "dev"]
import { mkdir, writeFile } from "node:fs/promises";

const ref = process.argv[2] ?? "dev";
const RAW = `https://raw.githubusercontent.com/cadon/ARKStatsExtractor/${ref}`;
const VALUES = `${RAW}/ARKBreedingStats/json/values`;
const outDir = new URL("../data/", import.meta.url);

async function fetchText(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.text();
}

const [base, asa, foods, license] = await Promise.all([
  fetchText(`${VALUES}/values.json`).then(JSON.parse),
  fetchText(`${VALUES}/ASA-values.json`).then(JSON.parse),
  fetchText(`${RAW}/ARKBreedingStats/json/tamingFoodData.json`).then(JSON.parse),
  fetchText(`${RAW}/LICENSE`),
]);

// Same conditions as Species.LoadOverrides() in ASB, for the properties the site uses. An object
// is replaced as a whole, never merged: the ASA boneDamageAdjusters drop every ASE body part.
function applyOverrides(target, o) {
  const copy = ["name", "nameFemale", "nameMale", "variants", "fullStatsRaw", "altBaseStats",
    "TamedBaseHealthMultiplier", "statImprintMult", "mutationMult", "colors", "taming", "breeding",
    "statNames", "isFlyer", "noGender", "matesWith", "statLevelUpsAdditive", "statCaps", "boneDamageAdjusters"];
  for (const key of copy) if (o[key] != null) target[key] = o[key];
  if (o.displayedStats != null && o.displayedStats !== -1) target.displayedStats = o.displayedStats;
  if (o.skipWildLevelStats) target.skipWildLevelStats = o.skipWildLevelStats;
  return target;
}

const baseByPath = new Map(base.species.map((s) => [s.blueprintPath, s]));

const isDomesticable = (s) =>
  !!(s.taming && (s.taming.nonViolent || s.taming.violent)) ||
  !!(s.breeding && (s.breeding.incubationTime > 0 || s.breeding.gestationTime > 0));

const stripBlueprintSuffix = (bp) => (bp.endsWith("_C") ? bp.slice(0, -2) : bp);

// Colour ids as ASB's ArkColors.InitializeArkColors() assigns them with the ASA values loaded:
// base colours from 1, then the ASA dyes from its dyeStartIndex (128), overriding the ASE dyes.
const colors = new Map();
base.colorDefinitions.forEach(([name, rgba], i) => colors.set(i + 1, { id: i + 1, name, rgba }));
asa.dyeDefinitions.forEach(([name, rgba], i) => {
  const id = asa.dyeStartIndex + i;
  if (id <= 255) colors.set(id, { id, name, rgba, dye: true });
});

// D-35: wild colours of each region, by species name, for the public pages (a random wild look
// per visit instead of the same green everywhere). Colour names resolved to the ids above.
const colorIdByName = new Map([...colors.values()].map((c) => [c.name, c.id]));
const wildColors = new Map();

const species = [];
// Taming calculator data (D-41), kept apart from the library data. Food lists are keyed by species
// name, like Values.InitializeSpeciesAndColors() in ASB does.
const taming = [];
const TAMING_FIELDS = ["violent", "nonViolent", "tamingIneffectiveness", "affinityNeeded0", "affinityIncreasePL",
  "torporDepletionPS0", "foodConsumptionBase", "foodConsumptionMult", "wakeAffinityMult", "wakeFoodDeplMult"];
for (const override of asa.species) {
  if (!override.blueprintPath) continue;
  const merged = applyOverrides(structuredClone(baseByPath.get(override.blueprintPath) ?? { blueprintPath: override.blueprintPath }), override);
  if (!merged.name || !merged.fullStatsRaw || !isDomesticable(merged)) continue;

  species.push({
    blueprintPath: merged.blueprintPath,
    name: merged.name,
    ...(merged.nameFemale && { nameFemale: merged.nameFemale }),
    ...(merged.nameMale && { nameMale: merged.nameMale }),
    ...(merged.variants?.length && { variants: merged.variants }),
    fullStatsRaw: merged.fullStatsRaw,
    ...(merged.altBaseStats && { altBaseStats: merged.altBaseStats }),
    ...(merged.displayedStats != null && { displayedStats: merged.displayedStats }),
    skipWildLevelStats: merged.skipWildLevelStats ?? 0,
    ...(merged.TamedBaseHealthMultiplier != null && { tamedBaseHealthMultiplier: merged.TamedBaseHealthMultiplier }),
    ...(merged.statImprintMult && { statImprintMult: merged.statImprintMult }),
    ...(merged.mutationMult && { mutationMult: merged.mutationMult }),
    ...(merged.statLevelUpsAdditive && { statLevelUpsAdditive: merged.statLevelUpsAdditive }),
    ...(merged.statCaps && { statCaps: merged.statCaps }),
    ...(merged.statNames && { statNames: merged.statNames }),
    ...(merged.isFlyer && { isFlyer: true }),
    ...(merged.noGender && { noGender: true }),
    ...(merged.matesWith && { matesWith: merged.matesWith.map(stripBlueprintSuffix) }),
    ...(merged.breeding && { breeding: merged.breeding }),
    ...(merged.colors && { colorRegions: merged.colors.map((c) => c?.name ?? null) }),
  });

  // the first entry of a name wins (the base species comes before its event variants once sorted below)
  const wild = merged.colors?.map((c) => {
    const ids = (c?.colors ?? []).map((n) => colorIdByName.get(n)).filter((id) => id != null);
    return ids.length ? ids : null;
  });
  if (wild?.some(Boolean) && (!wildColors.has(merged.name) || !merged.variants?.length)) wildColors.set(merged.name, wild);

  // same species as the library catalog (src/catalog.ts keeps the ones that breed)
  if (merged.taming && merged.breeding) {
    const t = merged.taming;
    const food = foods.tamingFoodData[merged.name];
    taming.push({
      blueprintPath: merged.blueprintPath,
      name: merged.name,
      ...Object.fromEntries(TAMING_FIELDS.filter((k) => t[k] != null).map((k) => [k, t[k]])),
      // total torpor of a wild creature: base value and increase per wild level (Torpidity, index 2)
      torpor: merged.fullStatsRaw[2]?.slice(0, 2),
      ...(merged.boneDamageAdjusters && { boneDamageAdjusters: merged.boneDamageAdjusters }),
      ...(merged.immobilizedBy?.length && { immobilizedBy: merged.immobilizedBy }),
      ...(food && { eats: food.eats, ...(food.specialFoodValues && { specialFoodValues: food.specialFoodValues }) }),
    });
  }
}

species.sort((a, b) => a.name.localeCompare(b.name) || a.blueprintPath.localeCompare(b.blueprintPath));

await mkdir(outDir, { recursive: true });
await writeFile(
  new URL("species-asa.json", outDir),
  JSON.stringify({
    source: "ARK Smart Breeding (https://github.com/cadon/ARKStatsExtractor), MIT License",
    asbRef: ref,
    baseValuesVersion: base.version,
    asaValuesVersion: asa.version,
    species,
    colors: [...colors.values()].sort((a, b) => a.id - b.id),
  }),
);
await writeFile(
  new URL("taming-asa.json", outDir),
  JSON.stringify({
    source: "ARK Smart Breeding (https://github.com/cadon/ARKStatsExtractor), MIT License",
    asbRef: ref,
    foodVersion: foods.version,
    // values of the foods when a species has no special value for them
    defaultFoods: foods.tamingFoodData.default.specialFoodValues,
    species: taming,
  }),
);
const usedIds = new Set([...wildColors.values()].flat(2).filter((id) => id != null));
await writeFile(
  new URL("wild-colors-asa.json", outDir),
  JSON.stringify({
    source: "ARK Smart Breeding (https://github.com/cadon/ARKStatsExtractor), MIT License",
    asbRef: ref,
    // linear RGBA of the colours used below, by id
    palette: Object.fromEntries([...usedIds].sort((a, b) => a - b).map((id) => [id, colors.get(id).rgba])),
    // species name -> for each of the 6 regions, the ids of its wild colours (null: region unused)
    species: Object.fromEntries([...wildColors].sort(([a], [b]) => a.localeCompare(b))),
  }),
);
await writeFile(new URL("ASB-LICENSE.txt", outDir), license);

console.log(
  `${species.length} ASA species and ${colors.size} colours written (ASA values ${asa.version}, base ${base.version}).`,
);
