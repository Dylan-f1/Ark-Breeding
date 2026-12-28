import { describe, expect, it } from "vitest";
import asb from "../data/taming-asa.json";
import { buildCatalog } from "./catalog";
import { OWN_TAMING_FOODS, withOwnTaming } from "./own-taming";
import { ASA_SPECIES } from "./species-data";
import {
  knockoutItemCount,
  preferredKibble,
  tameWithFood,
  tamingDisplay,
  tamingFoods,
  totalTorpor,
  type TamingSpecies,
} from "./taming";
import { DEFAULT_FOODS, KNOCKOUT_METHODS, findKnockoutMethod, findTamingMethod, findTamingSpecies } from "./taming-data";

const BLUEPRINT = "/Game/Packs/TidesOfFortune/Dinos/Paleoctopus/Palaeoctopus_Character_BP.Palaeoctopus_Character_BP";
const asbSpecies = asb.species as TamingSpecies[];
const asbOctopus = asbSpecies.find((s) => s.blueprintPath === BLUEPRINT)!;
const entry = buildCatalog(ASA_SPECIES).find((e) => e.label === "Palaeoctopus")!;
const octopus = () => findTamingSpecies(BLUEPRINT)!;

describe("EF-29 Paléoctopus : nos nourritures", () => {
  it("is the catalog's species, and it is computed like any other", () => {
    expect(entry.raw.blueprintPath).toBe(BLUEPRINT);
    // Given the page's lookups, Then it is calculable: its own knock-out is not a taming method
    expect(findTamingMethod(entry.id)).toBeUndefined();
    expect(tamingDisplay(findTamingSpecies(entry.raw.blueprintPath), findTamingMethod(entry.id))).toBe("calculable");
    expect(tamingFoods(octopus(), DEFAULT_FOODS)).toHaveLength(11);
    expect(preferredKibble(octopus(), DEFAULT_FOODS)?.name).toBe("Exceptional Kibble");
  });

  it("marks these foods « à confirmer en jeu », and only them", () => {
    expect(octopus().foodsToConfirm).toBe(true);
    const marked = asbSpecies.filter((s) => findTamingSpecies(s.blueprintPath)?.foodsToConfirm);
    expect(marked.map((s) => s.blueprintPath)).toEqual([BLUEPRINT]);
  });

  // wikily.gg's calculator, level 150, official rates, read on 28/12/2026: food, pieces, seconds,
  // effectiveness in %. Pieces and times are partly circular (the food values are deduced from them),
  // the effectiveness is an independent check.
  it.each([
    ["Raw Prime Fish Meat", 13, 118, 99.65, 1],
    ["Exceptional Kibble", 17, 1305, 99.39, 1],
    ["Raw Mutton", 27, 1216, 98.47, 1],
    ["Raw Prime Meat", 34, 1531, 97.61, 1],
    ["Cooked Lamb Chop", 50, 2248, 94.93, 1],
    ["Cooked Prime Meat", 67, 3012, 91.18, 1],
    ["Raw Fish Meat", 80, 361, 87.83, 1],
    ["Raw Meat", 100, 4501, 82.19, 1],
    // ours says 3 840 s, the calculator 3 838: the only case 2 s off (food value of this fish)
    ["Cooked Prime Fish Meat", 166, 3838, 62.5, 2],
    ["Cooked Meat", 199, 4478, 53.67, 1],
    ["Cooked Fish Meat", 498, 5603, 15.62, 1],
  ] as const)("level 150 with %s: %i pieces", (food, pieces, seconds, effectiveness, tolerance) => {
    const r = tameWithFood(octopus(), DEFAULT_FOODS, 150, food)!;
    expect(r.pieces).toBe(pieces);
    expect(Math.abs(r.seconds - seconds)).toBeLessThanOrEqual(tolerance);
    expect(Math.abs(r.effectiveness * 100 - effectiveness)).toBeLessThanOrEqual(0.3);
  });

  it("goes away by itself as soon as ASB gives its own food list", () => {
    // Given ASB without a food list: ours are added, ASB's object is not touched
    expect(asbOctopus.eats).toBeUndefined();
    expect(withOwnTaming([asbOctopus])[0]!.eats).toEqual(Object.keys(OWN_TAMING_FOODS[0]!.foods));
    expect(asbOctopus.eats).toBeUndefined();
    // When ASB publishes one, Then its species comes through as it is
    const published: TamingSpecies = { ...asbOctopus, eats: ["Raw Meat"] };
    expect(withOwnTaming([published])[0]).toBe(published);
  });

  it("leaves the Gen_Outpost and the Alpha alone", () => {
    const others = asbSpecies.filter((s) => /Palaeoctopus/.test(s.blueprintPath) && s.blueprintPath !== BLUEPRINT);
    expect(others.length).toBeGreaterThan(0);
    for (const s of others) expect(findTamingSpecies(s.blueprintPath)).toEqual(s);
  });
});

describe("EF-29 Paléoctopus : sa mise KO", () => {
  const method = findKnockoutMethod(entry.id)!;

  it("is found by the catalog id, with its steps and source", () => {
    expect(method.name).toBe("Palaeoctopus");
    expect(method.item).toEqual({ name: "Bio Toxin", torpor: 800 });
    expect(method.steps.length).toBeGreaterThanOrEqual(3);
    expect(method.watchOut.length).toBeGreaterThan(0);
    expect(method.sources[0]!.url).toBe("https://ark.wiki.gg/wiki/Palaeoctopus");
    expect(method.consulted).toBe("2026-12-28");
    expect(KNOCKOUT_METHODS).toEqual([method]);
    expect(findKnockoutMethod("Rex_Character_BP")).toBeUndefined();
  });

  it("needs 25 bio toxins at level 150 (torpor 19 880, the wiki's figure)", () => {
    expect(totalTorpor(octopus(), 150)).toBeCloseTo(19880, 6);
    expect(knockoutItemCount(octopus(), 150, method.item)).toBe(25);
  });

  it("rounds up, never past an exact multiple, at every level", () => {
    // torpor = 2 000 + 120 per level above 1, in whole numbers
    for (let level = 1; level <= 600; level++) {
      expect(knockoutItemCount(octopus(), level, method.item), `level ${level}`).toBe(Math.ceil((2000 + 120 * (level - 1)) / 800));
    }
  });
});
