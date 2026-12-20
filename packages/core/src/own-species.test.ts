import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import asb from "../data/species-asa.json";
import { buildCatalog, buildPublicCatalog, speciesSlug } from "./catalog";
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

  it("un Vitryon né en élevage, imprégné à 50 %, s'extrait sans temps de maturation connu", () => {
    // Given un bébé devenu adulte, niveaux connus, imprégnation 50 %
    const species = prepareSpecies(findSpeciesById("ClassicDragon_Crystal_Character_BP")!, OFFICIAL_SERVER_SETTINGS.multipliers);
    expect(species.maturationTimeAdjusted).toBeNull();
    const wild = perStat([30, 31, 32, 33, 34, 35], 195);
    const values = wild.map((w, s) => calculateStatValue(species, s, { wild: w, dom: 0 }, { tamed: true, tamingEffectiveness: 1, imprintingBonus: 0.5, round: false }));
    // When il est extrait comme un export d'élevage
    const result = extractCreature({ species, level: 196, statValues: values, kind: "bred", imprintingBonus: 0.5, highPrecisionInputs: true, maxWildLevel: 150 });
    // Then ses niveaux et son imprégnation sont retrouvés (l'imprégnation par câlin vaut 0 : aucun minuteur)
    expect(result.valid).toBe(true);
    expect(result.unique).toBe(true);
    expect(SIX.map((s) => result.results[s]![result.chosen[s]!]!.levelWild)).toEqual([30, 31, 32, 33, 34, 35]);
    expect(result.imprintingBonus).toBeCloseTo(0.5, 6);
    expect(imprintingGainPerCuddle(species)).toBe(0);
  });

  it("n'a pas de temps d'élevage inventés : pas de minuteur, mais l'espèce se reproduit", () => {
    const raw = findSpeciesByBlueprint(OWN_SPECIES[0]!.blueprintPath)!;
    expect(raw.breeding).toBeUndefined();
    expect(raw.breedingTimesUnknown).toBe(true);
    expect(breedingTimes(raw, OFFICIAL_SERVER_SETTINGS.multipliers)).toBeNull();
    expect(raw.colorRegions).toBeUndefined();
  });
});

// D-43: ASB stays a witness. The day it publishes one of our species, this test fails until the
// difference between its values and ours is explained (and the values settled).
describe("D-43 témoin ASB pour nos espèces", () => {
  const asbSpecies = asb.species as RawSpecies[];

  it.each(OWN_SPECIES.map((s) => [s.name, s] as const))("%s : ASB ne l'a pas encore, ou a les mêmes valeurs", (_, own) => {
    const theirs = asbSpecies.find((s) => s.blueprintPath === own.blueprintPath);
    if (theirs) {
      expect(theirs.fullStatsRaw, `ASB publie ${own.name} : comparer ses valeurs aux nôtres (D-43)`).toEqual(own.fullStatsRaw);
    } else expect(theirs).toBeUndefined();
  });

  it("garde nos valeurs quand ASB publie le même blueprint, sans doublon", () => {
    const own = OWN_SPECIES[0]!;
    const theirs: RawSpecies = { ...own, fullStatsRaw: own.fullStatsRaw.map(() => null) };
    const merged = withOwnSpecies([theirs], OWN_SPECIES);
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
