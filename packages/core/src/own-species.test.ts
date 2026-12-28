import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import asb from "../data/species-asa.json";
import { buildCatalog, buildPublicCatalog, speciesSlug } from "./catalog";
import { correctSpecies } from "./corrections";
import { speciesIdFromBlueprint } from "./creature";
import { parseExportFile } from "./export-file";
import { extractCreature, keepLevels } from "./extract-creature";
import { OWN_SPECIES, withOwnSpecies } from "./own-species";
import { OFFICIAL_SERVER_SETTINGS } from "./server-settings";
import { prepareSpecies, type RawSpecies } from "./species";
import { ASA_SPECIES, findSpeciesByBlueprint, findSpeciesById } from "./species-data";
import { calculateStatValue } from "./stat-value";
import { imprintingGainPerCuddle } from "./extraction";
import { Stat } from "./stats";
import { TAMING_METHODS } from "./taming-methods";
import { breedingTimes } from "./timers";

/**
 * Public species pages (and sitemap entries) before D-50: the catalog had 180 species (taming.test.ts
 * then: 113 calculable + 25 with steps + 42 missing), plus the 7 creatures listed as "stats à venir".
 */
const PUBLIC_PAGES_BEFORE_D50 = 187;

const SIX = [Stat.Health, Stat.Stamina, Stat.Oxygen, Stat.Food, Stat.Weight, Stat.MeleeDamage];

const readExport = (file: string) =>
  parseExportFile(readFileSync(new URL(`../test-data/vitryon/${file}`, import.meta.url), "utf8"))!;

// D-47: the three Vitryons exported by Dylan on 20/12/2026 (Way of Survivors, official stat
// multipliers), tamed in the wild, with the levels he read with the Tek binoculars.
const VITRYONS = [
  { file: "DinoExport_82111911197756944.ini", name: "F Vitryon 1", wild: [44, 33, 37, 37, 32, 26], dom: [0, 0, 0, 0, 0, 54] },
  { file: "DinoExport_11454845158205119.ini", name: "F Vitryon 2", wild: [32, 44, 40, 28, 48, 32], dom: [0, 0, 0, 0, 0, 0] },
  { file: "DinoExport_386893353467841668.ini", name: "M Vitryon 1", wild: [45, 29, 28, 32, 40, 27], dom: [0, 0, 0, 0, 0, 0] },
];

/** Extracts an export as the library import does (import-exports.ts), with the official settings. */
function importVitryon(file: string, tamingEffectiveness?: { min: number; max: number }) {
  const exported = readExport(file);
  const raw = findSpeciesByBlueprint(exported.blueprintPath);
  const settings = OFFICIAL_SERVER_SETTINGS;
  const result = extractCreature({
    species: prepareSpecies(raw!, settings.multipliers),
    level: exported.level,
    statValues: exported.statValues,
    kind: exported.isBred ? "bred" : "tamed",
    imprintingBonus: exported.imprintingBonus,
    highPrecisionInputs: true,
    maxWildLevel: settings.maxWildLevel,
    tamingEffectiveness,
  });
  const chosen = (r: typeof result, s: number) => r.results[s]![r.chosen[s]!]!;
  return {
    exported,
    raw,
    result,
    wildOf: (r: typeof result) => SIX.map((s) => chosen(r, s).levelWild),
    domOf: (r: typeof result) => SIX.map((s) => chosen(r, s).levelDom),
    torpidityOf: (r: typeof result) => chosen(r, Stat.Torpidity).levelWild,
  };
}

/** Levels per stat index (12), for keepLevels. */
function perStat(six: number[], torpidity: number) {
  const out = Array<number>(12).fill(0);
  SIX.forEach((s, i) => (out[s] = six[i]!));
  out[Stat.Torpidity] = torpidity;
  return out;
}

describe("D-47 Vitryon : nos valeurs, mesurées sur les exports du jeu", () => {
  it.each(VITRYONS)("$name : l'export est reconnu et ses niveaux tombent juste", ({ file, name, wild, dom }) => {
    // Given l'export du jeu
    const { exported, raw } = importVitryon(file);
    // Then c'est un Vitryon apprivoisé sauvage, et les niveaux des jumelles font son niveau
    expect(exported.name).toBe(name);
    expect(raw?.name).toBe("Vitryon");
    expect(exported.isBred).toBe(false);
    const total = wild.reduce((a, b) => a + b, 0);
    expect(total + dom.reduce((a, b) => a + b, 0) + 1).toBe(exported.level);
  });

  it.each(VITRYONS.filter((v) => v.dom.every((d) => d === 0)))(
    "$name (sans point domestique) : l'import trouve une seule solution, celle des jumelles Tek",
    ({ file, wild, dom }) => {
      // When les niveaux sont extraits comme à l'import de la bibliothèque
      const { result, wildOf, domOf, torpidityOf } = importVitryon(file);
      // Then une seule solution, sans stat laissée inconnue, avec les niveaux des jumelles
      expect(result.valid).toBe(true);
      expect(result.unique).toBe(true);
      expect(result.unverifiedStats).toEqual([]);
      expect(wildOf(result)).toEqual(wild);
      expect(domOf(result)).toEqual(dom);
      expect(torpidityOf(result)).toBe(wild.reduce((a, b) => a + b, 0));
      // apprivoisé à 100 % d'efficacité : la plage trouvée contient 1, à 0,3 % près
      expect(result.tamingEffectiveness).toBeGreaterThan(0.997);
      expect(result.tamingEffectiveness).toBeLessThanOrEqual(1.001);
    },
  );

  it("F Vitryon 1 (54 points en mêlée) : les niveaux des jumelles sont une solution exacte, unique à 100 % d'efficacité", () => {
    const { file, wild, dom } = VITRYONS[0]!;
    const total = wild.reduce((a, b) => a + b, 0);
    // When l'export est importé sans connaître l'efficacité d'apprivoisement
    const { result, wildOf, domOf, torpidityOf } = importVitryon(file);
    // Then l'import réussit, sans stat inconnue, mais demande au joueur de vérifier : seule la mêlée
    // dépend de l'efficacité (la nourriture n'en dépend plus depuis le patch 97, D-40), donc l'export
    // ne dit pas combien de ses 54 points sont en mêlée. Lumina et Gargantar, avec les valeurs d'ASB,
    // en sont au même point aux mêmes niveaux (test suivant) : ce n'est pas une erreur de nos valeurs.
    // Le choix par défaut de l'import (mêlée 35 + 36) est faux : le joueur doit retenir 26 + 54.
    expect(result.valid).toBe(true);
    expect(result.unique).toBe(false);
    expect(result.unverifiedStats).toEqual([]);
    // And les niveaux des jumelles sont parmi les solutions (le joueur les retient, EF-09)
    const kept = keepLevels(result, perStat(wild, total), perStat(dom, 0));
    expect(kept).not.toBeNull();
    expect(wildOf(kept!)).toEqual(wild);
    expect(domOf(kept!)).toEqual(dom);
    expect(kept!.tamingEffectiveness).toBeGreaterThan(0.998);

    // When l'efficacité est connue (100 %, comme les deux autres Vitryons)
    const known = importVitryon(file, { min: 0.99, max: 1 });
    // Then une seule solution : exactement celle des jumelles
    expect(known.result.valid).toBe(true);
    expect(known.result.unique).toBe(true);
    expect(known.wildOf(known.result)).toEqual(wild);
    expect(known.domOf(known.result)).toEqual(dom);
    expect(known.torpidityOf(known.result)).toBe(total);
  });

  it("la même ambiguïté touche Lumina et Gargantar (valeurs d'ASB) aux mêmes niveaux : elle ne vient pas de nos valeurs", () => {
    const wild = perStat(VITRYONS[0]!.wild, 209);
    const dom = perStat(VITRYONS[0]!.dom, 0);
    for (const id of ["Lumina_Character_BP", "Gargantar_Character_BP", "ClassicDragon_Crystal_Character_BP"]) {
      // Given un dino apprivoisé à 100 % avec les niveaux de F Vitryon 1, valeurs calculées sans arrondi
      const species = prepareSpecies(findSpeciesById(id)!, OFFICIAL_SERVER_SETTINGS.multipliers);
      const values = wild.map((w, s) => calculateStatValue(species, s, { wild: w, dom: dom[s] }, { tamed: true, tamingEffectiveness: 1, round: false }));
      // When il est extrait sans connaître l'efficacité
      const result = extractCreature({ species, level: 264, statValues: values, kind: "tamed", highPrecisionInputs: true, maxWildLevel: 150 });
      // Then plusieurs répartitions de la mêlée restent possibles, pour chaque espèce
      expect(result.valid, id).toBe(true);
      expect(result.unique, id).toBe(false);
      expect(keepLevels(result, wild, dom), id).not.toBeNull();
    }
  });

  it.each([
    { cas: "avec son temps de maturation", breeding: true },
    { cas: "sans temps de maturation connu (D-49)", breeding: false },
  ])("un Vitryon né en élevage, imprégné à 50 %, s'extrait $cas", ({ breeding }) => {
    // Given un bébé devenu adulte, niveaux connus, imprégnation 50 %
    const vitryon = findSpeciesById("ClassicDragon_Crystal_Character_BP")!;
    const raw = breeding ? vitryon : { ...vitryon, breeding: undefined, breedingTimesUnknown: true };
    const species = prepareSpecies(raw, OFFICIAL_SERVER_SETTINGS.multipliers);
    expect(species.maturationTimeAdjusted !== null).toBe(breeding);
    const wild = perStat([30, 31, 32, 33, 34, 35], 195);
    const values = wild.map((w, s) => calculateStatValue(species, s, { wild: w, dom: 0 }, { tamed: true, tamingEffectiveness: 1, imprintingBonus: 0.5, round: false }));
    // When il est extrait comme un export d'élevage
    const result = extractCreature({ species, level: 196, statValues: values, kind: "bred", imprintingBonus: 0.5, highPrecisionInputs: true, maxWildLevel: 150 });
    // Then ses niveaux et son imprégnation sont retrouvés (sans temps de maturation, un câlin vaut 0)
    expect(result.valid).toBe(true);
    expect(result.unique).toBe(true);
    expect(SIX.map((s) => result.results[s]![result.chosen[s]!]!.levelWild)).toEqual([30, 31, 32, 33, 34, 35]);
    expect(result.imprintingBonus).toBeCloseTo(0.5, 6);
    expect(imprintingGainPerCuddle(species) > 0).toBe(breeding);
  });

  it("D-50 : avec le gain domestique de mêlée du wiki (0,1), les niveaux des jumelles de F Vitryon 1 sont impossibles", () => {
    const { file, wild, dom } = VITRYONS[0]!;
    const total = wild.reduce((a, b) => a + b, 0);
    // Given les valeurs du wiki, identiques aux nôtres sauf la mêlée domestique (0,1 au lieu de 0,12)
    const ours = findSpeciesById("ClassicDragon_Crystal_Character_BP")!;
    const wikiMelee: RawSpecies = {
      ...ours,
      fullStatsRaw: ours.fullStatsRaw.map((s, i) => (i === Stat.MeleeDamage ? [1, 0.05, 0.1, -0.25, 0.4] : s)),
    };
    const exported = readExport(file);
    // When l'export est extrait avec elles
    const result = extractCreature({
      species: prepareSpecies(wikiMelee, OFFICIAL_SERVER_SETTINGS.multipliers),
      level: exported.level,
      statValues: exported.statValues,
      kind: "tamed",
      highPrecisionInputs: true,
      maxWildLevel: OFFICIAL_SERVER_SETTINGS.maxWildLevel,
    });
    // Then 26 sauvages + 54 domestiques en mêlée ne donnent la valeur de l'export à aucune efficacité
    // (il faudrait plus de 100 %) : le relevé gagne, nous gardons 0,12
    expect(result.valid && keepLevels(result, perStat(wild, total), perStat(dom, 0))).toBeFalsy();
    expect(ours.fullStatsRaw[Stat.MeleeDamage]).toEqual([1, 0.05, 0.12, -0.25, 0.4]);
  });
});

// D-50: the seven other creatures of Dragontopia that ASB does not have, with the wiki's values.
const FROM_WIKI = [
  { name: "Khoron", id: "DracoHydra_Character_BP", slug: "khoron", wikiPath: "/Game/Dragontopia/Dragons/Hydra/DracoHydra_Character_BP.DracoHydra_Character_BP_C" },
  { name: "Nanuqo", id: "ClassicDragon_Ice_Character_BP", slug: "nanuqo", wikiPath: "/Game/Dragontopia/Dragons/Classic/Ice/ClassicDragon_Ice_Character_BP.ClassicDragon_Ice_Character_BP_C" },
  { name: "Pyraxus", id: "ClassicDragon_Fire_Character_BP", slug: "pyraxus", wikiPath: "/Game/Dragontopia/Dragons/Classic/Fire/ClassicDragon_Fire_Character_BP.ClassicDragon_Fire_Character_BP_C" },
  { name: "Qilin", id: "Qilin_Character_BP", slug: "qilin", wikiPath: "/Game/Dragontopia/Dragons/Qilin/Qilin_Character_BP.Qilin_Character_BP" },
  { name: "Silvanor", id: "ClassicDragon_Grass_Character_BP", slug: "silvanor", wikiPath: "/Game/Dragontopia/Dragons/Classic/Grass/ClassicDragon_Grass_Character_BP.ClassicDragon_Grass_Character_BP_C" },
  { name: "Xeranox", id: "XWing_Character_BP", slug: "xeranox", wikiPath: "/Game/Dragontopia/Dragons/XWing/XWing_Character_BP.XWing_Character_BP_C" },
  { name: "Zuffin", id: "DracoPorcupine_Character_BP", slug: "zuffin", wikiPath: "/Game/Dragontopia/Dragons/Porcupine/DracoPorcupine_Character_BP.DracoPorcupine_Character_BP_C" },
];

/** Values a tamed creature with these levels shows, computed by the project's own formulas, no rounding. */
function tamedValues(raw: RawSpecies, wild: number[], dom: number[], tamingEffectiveness: number) {
  const species = prepareSpecies(raw, OFFICIAL_SERVER_SETTINGS.multipliers);
  const values = wild.map((w, s) => calculateStatValue(species, s, { wild: w, dom: dom[s] }, { tamed: true, tamingEffectiveness, round: false }));
  return { species, values };
}

describe("D-50 les 7 autres créatures de Dragontopia, valeurs du wiki", () => {
  it.each(FROM_WIKI)("$name : le blueprint d'un export du jeu trouve l'espèce, sous l'identifiant de ses étapes", ({ name, id, wikiPath }) => {
    // Given un export du jeu de cette créature (celui d'un Vitryon, avec sa classe à elle)
    const text = readFileSync(new URL("../test-data/vitryon/DinoExport_11454845158205119.ini", import.meta.url), "utf8")
      .replace(/^DinoClass=.*$/m, `DinoClass=${wikiPath.endsWith("_C") ? wikiPath : `${wikiPath}_C`}`);
    const exported = parseExportFile(text)!;
    // When l'import cherche son espèce
    const raw = findSpeciesByBlueprint(exported.blueprintPath);
    // Then c'est elle, avec l'identifiant des étapes d'apprivoisement
    expect(raw?.name).toBe(name);
    expect(speciesIdFromBlueprint(raw!.blueprintPath)).toBe(id);
    expect(TAMING_METHODS.find((m) => m.id === id)?.name).toBe(name);
  });

  it.each(FROM_WIKI)("$name : une créature sauvage apprivoisée est retrouvée exactement par l'extraction", ({ id }) => {
    // Given une créature apprivoisée à 87 %, niveaux sauvages connus, aucun point dépensé
    const wild = perStat([31, 18, 27, 40, 22, 35], 173);
    const { species, values } = tamedValues(findSpeciesById(id)!, wild, Array<number>(12).fill(0), 0.87);
    // When elle est extraite comme à l'import
    const result = extractCreature({ species, level: 174, statValues: values, kind: "tamed", highPrecisionInputs: true, maxWildLevel: 150 });
    // Then une seule solution, celle des niveaux de départ, avec son efficacité
    expect(result.valid).toBe(true);
    expect(result.unique).toBe(true);
    expect(SIX.map((s) => result.results[s]![result.chosen[s]!]!.levelWild)).toEqual([31, 18, 27, 40, 22, 35]);
    expect(SIX.map((s) => result.results[s]![result.chosen[s]!]!.levelDom)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(result.results[Stat.Torpidity]![result.chosen[Stat.Torpidity]!]!.levelWild).toBe(173);
    expect(result.tamingEffectiveness).toBeCloseTo(0.87, 2);
  });

  it.each(FROM_WIKI)("$name : avec des points domestiques, les niveaux de départ sont retrouvés", ({ id }) => {
    // Given la même créature, avec 20 points en vie et 25 en mêlée
    const wild = perStat([31, 18, 27, 40, 22, 35], 173);
    const dom = perStat([20, 0, 0, 0, 0, 25], 0);
    const { species, values } = tamedValues(findSpeciesById(id)!, wild, dom, 0.87);
    // When elle est extraite sans connaître l'efficacité
    const result = extractCreature({ species, level: 219, statValues: values, kind: "tamed", highPrecisionInputs: true, maxWildLevel: 150 });
    // Then les niveaux de départ sont une solution (le joueur la retient, EF-09 ; comme pour F Vitryon 1,
    // la mêlée peut en avoir d'autres)
    expect(result.valid).toBe(true);
    const kept = keepLevels(result, wild, dom);
    expect(kept).not.toBeNull();
    expect(SIX.map((s) => kept!.results[s]![kept!.chosen[s]!]!.levelWild)).toEqual([31, 18, 27, 40, 22, 35]);
    // And quand l'efficacité est connue, c'est la seule (sauf Zuffin : test suivant)
    const known = extractCreature({ species, level: 219, statValues: values, kind: "tamed", highPrecisionInputs: true, maxWildLevel: 150, tamingEffectiveness: { min: 0.865, max: 0.875 } });
    expect(known.valid).toBe(true);
    if (id === "DracoPorcupine_Character_BP") return;
    expect(known.unique).toBe(true);
    expect(SIX.map((s) => known.results[s]![known.chosen[s]!]!.levelWild)).toEqual([31, 18, 27, 40, 22, 35]);
    expect(SIX.map((s) => known.results[s]![known.chosen[s]!]!.levelDom)).toEqual([20, 0, 0, 0, 0, 25]);
  });

  it("Zuffin : endurance à +10 % sauvage et +10 % domestique, la répartition reste ambiguë, comme pour la Dreadmare (ASB)", () => {
    // Given les niveaux du test précédent, efficacité connue
    const wild = perStat([31, 18, 27, 40, 22, 35], 173);
    const dom = perStat([20, 0, 0, 0, 0, 25], 0);
    for (const id of ["DracoPorcupine_Character_BP", "DarkPegasus_Character_BP"]) {
      const { species, values } = tamedValues(findSpeciesById(id)!, wild, dom, 0.87);
      // When elle est extraite
      const known = extractCreature({ species, level: 219, statValues: values, kind: "tamed", highPrecisionInputs: true, maxWildLevel: 150, tamingEffectiveness: { min: 0.865, max: 0.875 } });
      // Then 18 sauvages valent 4 sauvages + 10 domestiques (1 + 18 × 0,1 = (1 + 4 × 0,1) × (1 + 10 × 0,1)) : plusieurs solutions,
      // dont exactement les niveaux de départ (le joueur la retient, EF-09)
      expect(known.valid, id).toBe(true);
      expect(known.unique, id).toBe(false);
      const kept = keepLevels(known, wild, dom);
      expect(kept, id).not.toBeNull();
      expect(SIX.map((s) => kept!.results[s]![kept!.chosen[s]!]!.levelWild), id).toEqual([31, 18, 27, 40, 22, 35]);
      expect(SIX.map((s) => kept!.results[s]![kept!.chosen[s]!]!.levelDom), id).toEqual([20, 0, 0, 0, 0, 25]);
    }
  });

  it.each(FROM_WIKI)("$name : des points en endurance et en poids restent parmi les solutions", ({ id }) => {
    // Given 10 points en endurance et 15 en poids : gains sauvage et domestique proches, la répartition
    // entre les deux est ambiguë pour toute espèce (le joueur choisit, EF-09)
    const wild = perStat([31, 18, 27, 40, 22, 35], 173);
    const dom = perStat([0, 10, 0, 0, 15, 0], 0);
    const { species, values } = tamedValues(findSpeciesById(id)!, wild, dom, 0.87);
    const result = extractCreature({ species, level: 199, statValues: values, kind: "tamed", highPrecisionInputs: true, maxWildLevel: 150 });
    // Then les niveaux de départ sont une solution
    expect(result.valid).toBe(true);
    expect(keepLevels(result, wild, dom)).not.toBeNull();
  });
});

/** "3:20:35:33" or "4:59:58" in seconds. */
const clock = (text: string) =>
  text
    .split(":")
    .reverse()
    .reduce((total, n, i) => total + Number(n) * [1, 60, 3600, 86400][i]!, 0);

// Times and egg temperatures of wikily.gg, read on 28/12/2026 (own-species.ts).
const EGG_TEMPERATURES: Record<string, [number, number]> = {
  Vitryon: [70, 80],
  Khoron: [50, 60],
  Nanuqo: [0, 5],
  Pyraxus: [120, 130],
  Qilin: [24, 28],
  Silvanor: [30, 36],
  Xeranox: [10, 14],
  Zuffin: [36, 40],
};

describe("ENF-08 temps d'élevage de nos 8 espèces", () => {
  it.each(OWN_SPECIES.map((s) => [s.name, s] as const))("%s : incubation, maturation, température, pas de régions de couleur", (name, own) => {
    const raw = findSpeciesByBlueprint(own.blueprintPath)!;
    expect(raw).toBe(own);
    expect(raw.breedingTimesUnknown).toBeUndefined();
    const times = breedingTimes(raw, OFFICIAL_SERVER_SETTINGS.multipliers)!;
    expect(times.birth.kind).toBe("incubation");
    expect(Math.abs(times.birth.seconds - clock("4:59:58"))).toBeLessThanOrEqual(1);
    expect(Math.abs(times.maturation - clock(name === "Zuffin" ? "1:01:01:30" : "3:20:35:33"))).toBeLessThanOrEqual(1);
    // the hypothesis: Umbra's, Lumina's and Gargantar's
    expect(times.matingCooldown).toEqual([64800, 172800]);
    expect([raw.breeding!.eggTempMin, raw.breeding!.eggTempMax]).toEqual(EGG_TEMPERATURES[name]);
    expect(raw.colorRegions).toBeUndefined();
    expect(raw.variants).toBeUndefined();
  });

  it("à ×2 : Vitryon 2 h 29 min 59 s d'incubation, 46 h 17 min 46 s de maturation ; Zuffin 12 h 30 min 45 s", () => {
    const doubled = { ...OFFICIAL_SERVER_SETTINGS.multipliers, eggHatchSpeedMultiplier: 2, babyMatureSpeedMultiplier: 2 };
    const vitryon = breedingTimes(findSpeciesById("ClassicDragon_Crystal_Character_BP")!, doubled)!;
    expect(Math.abs(vitryon.birth.seconds - clock("2:29:59"))).toBeLessThanOrEqual(1);
    expect(Math.abs(vitryon.maturation - clock("46:17:46"))).toBeLessThanOrEqual(1);
    const zuffin = breedingTimes(findSpeciesById("DracoPorcupine_Character_BP")!, doubled)!;
    expect(Math.abs(zuffin.maturation - clock("12:30:45"))).toBeLessThanOrEqual(1);
  });

  it.each(["Umbra", "Lumina", "Gargantar"])("%s (témoin d'ASB) a les valeurs communes reprises pour les nôtres", (name) => {
    const b = ASA_SPECIES.find((s) => s.name === name)!.breeding!;
    expect([b.gestationTime, b.incubationTime, b.matingCooldownMin, b.matingCooldownMax]).toEqual([0, 17998.5601, 64800, 172800]);
    expect(b.maturationTime).toBe(333333.333);
  });

  it("les 8 sont proposées par les minuteurs (espèces du catalogue avec des temps d'élevage)", () => {
    // the same filter as the timers page (apps/web, timers.tsx)
    const offered = buildCatalog(ASA_SPECIES).filter((c) => c.raw.breeding).map((c) => c.label);
    for (const own of OWN_SPECIES) expect(offered).toContain(own.name);
  });
});

// D-43: ASB stays a witness. The day it publishes one of our species, this test fails until the
// difference between its values and ours is explained (and the values settled). ASB's values are
// compared once corrected for the game's later changes (D-40), as the site would use them.
describe("D-43 témoin ASB pour nos espèces", () => {
  const asbSpecies = asb.species as RawSpecies[];

  it("couvre nos 8 espèces de Dragontopia", () => {
    expect(OWN_SPECIES.map((s) => s.name).sort()).toEqual(["Khoron", "Nanuqo", "Pyraxus", "Qilin", "Silvanor", "Vitryon", "Xeranox", "Zuffin"]);
  });

  it.each(OWN_SPECIES.map((s) => [s.name, s] as const))("%s : ASB ne l'a pas encore, ou a les mêmes valeurs", (_, own) => {
    const theirs = asbSpecies.find((s) => s.blueprintPath === own.blueprintPath);
    if (theirs) {
      expect(correctSpecies(theirs).fullStatsRaw, `ASB publie ${own.name} : comparer ses valeurs aux nôtres (D-43)`).toEqual(own.fullStatsRaw);
    } else expect(theirs).toBeUndefined();
  });

  it("garde nos valeurs quand ASB publie le même blueprint, sans doublon", () => {
    const own = OWN_SPECIES[0]!;
    const theirs: RawSpecies = { ...own, fullStatsRaw: own.fullStatsRaw.map(() => null) };
    const merged = withOwnSpecies([theirs], [own]);
    expect(merged).toHaveLength(1);
    expect(merged[0]).toBe(own);
  });

  it("ajoute nos espèces une seule fois aux données d'espèces", () => {
    for (const own of OWN_SPECIES) expect(ASA_SPECIES.filter((s) => s.blueprintPath === own.blueprintPath)).toEqual([own]);
  });
});

describe("D-47 Vitryon dans le catalogue", () => {
  const catalog = buildCatalog(ASA_SPECIES);
  const publicList = buildPublicCatalog(ASA_SPECIES, TAMING_METHODS);

  it("entre dans le catalogue de la bibliothèque, à son adresse", () => {
    const entries = catalog.filter((e) => e.label === "Vitryon");
    expect(entries).toHaveLength(1);
    expect(entries[0]!.id).toBe("ClassicDragon_Crystal_Character_BP");
    expect(entries[0]!.slug).toBe("vitryon");
  });

  it("n'a qu'une fiche publique, complète, avec son dessin du dossier", () => {
    const pages = publicList.filter((e) => e.label === "Vitryon" || e.slug === speciesSlug("Vitryon"));
    expect(pages).toHaveLength(1);
    const page = pages[0]!;
    expect(page.slug).toBe("vitryon");
    expect(page.id).toBe(speciesIdFromBlueprint(OWN_SPECIES[0]!.blueprintPath));
    expect(page.data).not.toBeNull();
    expect(page.pending).toBeNull();
    expect(page.image).toEqual({ file: "Vitryon_ASA.webp", width: 640, height: 568 });
  });

  it("garde ses étapes d'apprivoisement", () => {
    const method = TAMING_METHODS.find((m) => m.id === "ClassicDragon_Crystal_Character_BP");
    expect(method?.name).toBe("Vitryon");
    expect(method?.notInAsb).toBeUndefined();
    expect(method?.steps.length).toBeGreaterThanOrEqual(3);
  });
});

describe("D-50 les 7 autres créatures de Dragontopia dans le catalogue", () => {
  const catalog = buildCatalog(ASA_SPECIES);
  const publicList = buildPublicCatalog(ASA_SPECIES, TAMING_METHODS);

  it.each(FROM_WIKI)("$name : une entrée du catalogue et une seule fiche publique, complète, avec son dessin", ({ name, id, slug }) => {
    const entries = catalog.filter((e) => e.label === name);
    expect(entries).toHaveLength(1);
    expect(entries[0]!.id).toBe(id);
    expect(entries[0]!.slug).toBe(slug);
    const pages = publicList.filter((e) => e.label === name || e.slug === slug);
    expect(pages).toHaveLength(1);
    expect(pages[0]!.data).not.toBeNull();
    expect(pages[0]!.pending).toBeNull();
    expect(pages[0]!.image?.file).toBe(`${name}_ASA.webp`);
  });

  it.each(FROM_WIKI)("$name : garde ses étapes d'apprivoisement, sans la marque « pas encore dans ASB »", ({ name, id }) => {
    const method = TAMING_METHODS.find((m) => m.id === id);
    expect(method?.name).toBe(name);
    expect(method?.notInAsb).toBeUndefined();
    expect(method?.steps.length).toBeGreaterThanOrEqual(3);
  });

  it("plus aucune fiche « stats à venir », et autant de pages publiques qu'avant (sitemap)", () => {
    // the Drathorak came after: a boss with no value, not one of the 7 (catalog.test.ts)
    const pages = publicList.filter((e) => e.id !== "TitanDragon_Character_BP");
    expect(pages.filter((e) => e.pending)).toEqual([]);
    expect(pages).toHaveLength(catalog.length);
    // the 7 moved from "stats à venir" to the catalog: same number of pages
    expect(pages).toHaveLength(PUBLIC_PAGES_BEFORE_D50);
  });
});
