import { describe, expect, it } from "vitest";
import asb from "../data/taming-asa.json";
import { buildCatalog } from "./catalog";
import { OWN_TAMING_FOODS, withOwnTaming } from "./own-taming";
import { ASA_SPECIES } from "./species-data";
import {
  OFFICIAL_TAMING_RATES,
  displayedTamingFoods,
  findFood,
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
const BISON_BLUEPRINT = "/Game/ASA/Dinos/Bison/Bison_Character_BP.Bison_Character_BP";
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

  it("marks these foods « à confirmer en jeu », and only ours, with where they come from", () => {
    expect(octopus().foodsToConfirm).toBe(true);
    expect(octopus().foodsSource).toContain("viennent de wikily.gg");
    const marked = asbSpecies.filter((s) => findTamingSpecies(s.blueprintPath)?.foodsToConfirm);
    expect(marked.map((s) => s.blueprintPath).sort()).toEqual([BISON_BLUEPRINT, BLUEPRINT].sort());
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

describe("EF-29 Bison : la liste des herbivores à croquette supérieure", () => {
  const bisonEntry = buildCatalog(ASA_SPECIES).find((e) => e.label === "Bison")!;
  const asbBison = asbSpecies.find((s) => s.blueprintPath === BISON_BLUEPRINT)!;
  const bison = () => findTamingSpecies(BISON_BLUEPRINT)!;
  const FOODS = ["Superior Kibble", "Archelon Algae (ASA)", "Vegetables", "Mejoberry", "Berries", "Sweet Vegetable Cake"];
  /** The two herbivores the list is taken from, the base game ones (several variants share their names). */
  const models = ["/Mammoth/Mammoth_Character_BP.Mammoth_Character_BP", "/WoollyRhino/Rhino_Character_BP.Rhino_Character_BP"].map(
    (end) => asbSpecies.find((s) => s.blueprintPath.endsWith(end))!,
  );

  it("is the catalog's species, computed with these six foods and the usual weapons", () => {
    expect(bisonEntry.raw.blueprintPath).toBe(BISON_BLUEPRINT);
    expect(tamingDisplay(bison(), findTamingMethod(bisonEntry.id))).toBe("calculable");
    expect(tamingFoods(bison(), DEFAULT_FOODS).map((f) => f.name)).toEqual(FOODS);
    expect(findKnockoutMethod(bisonEntry.id)).toBeUndefined();
  });

  it("has no new value: ASB's, the ones it gives the Mammoth and the Woolly Rhino", () => {
    for (const name of FOODS) {
      for (const model of models) {
        expect(model.eats, model.name).toContain(name);
        expect(findFood(bison(), DEFAULT_FOODS, name), `${name} / ${model.name}`).toEqual(findFood(model, DEFAULT_FOODS, name));
      }
    }
    // only the cake is written down, the others come from ASB's default table
    for (const name of FOODS.filter((n) => n !== "Sweet Vegetable Cake")) expect(findFood(bison(), DEFAULT_FOODS, name)).toBe(DEFAULT_FOODS[name]);
  });

  it("shows the superior kibble as its only one, and says where its list comes from", () => {
    expect(preferredKibble(bison(), DEFAULT_FOODS)?.name).toBe("Superior Kibble");
    expect(displayedTamingFoods(bison(), DEFAULT_FOODS).filter((f) => /kibble/i.test(f.name))).toHaveLength(1);
    expect(bison().foodsToConfirm).toBe(true);
    expect(bison().foodsSource).toContain("Mammouth, Rhinocéros laineux");
    expect(bison().foodsSource).not.toContain("wikily");
  });

  it("goes away by itself as soon as ASB gives its own food list", () => {
    expect(asbBison.eats).toBeUndefined();
    expect(asbBison.specialFoodValues).toBeUndefined();
    const published: TamingSpecies = { ...asbBison, eats: ["Berries"] };
    expect(withOwnTaming([published])[0]).toBe(published);
  });

  it.each(FOODS)("level 150 with %s: whole quantities above 0, fewer as the taming speed goes up", (food) => {
    const pieces = [1, 2, 5].map(
      (tamingSpeed) => tameWithFood(bison(), DEFAULT_FOODS, 150, food, { ...OFFICIAL_TAMING_RATES, tamingSpeed })!.pieces,
    );
    for (const p of pieces) {
      expect(Number.isInteger(p)).toBe(true);
      expect(p).toBeGreaterThan(0);
    }
    expect(pieces[0]).toBeGreaterThan(pieces[1]!);
    expect(pieces[1]).toBeGreaterThan(pieces[2]!);
  });
});
