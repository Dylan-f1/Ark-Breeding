import { describe, expect, it } from "vitest";
import { buildCatalog } from "./catalog";
import { ASA_SPECIES } from "./species-data";
import { OFFICIAL_TAMING_RATES, tameWithFood, tameWithFoods, type FoodTable, type TamingSpecies } from "./taming";
import { DEFAULT_FOODS, findTamingSpecies } from "./taming-data";

const species = (name: string) => {
  const entry = buildCatalog(ASA_SPECIES).find((e) => e.label === name);
  const taming = entry && findTamingSpecies(entry.raw.blueprintPath);
  if (!taming) throw new Error(`no taming data for ${name}`);
  return taming;
};

// Control cases worked out apart from this code: official rates, Bison level 150, knocked out
describe("tameWithFoods: a number of kibble, then something else", () => {
  const mix = (kibble: number) => tameWithFoods(species("Bison"), DEFAULT_FOODS, 150, [{ name: "Superior Kibble", max: kibble }, { name: "Vegetables" }])!;
  const percent = (v: number) => Math.round(v * 1000) / 10;
  const hoursMinutes = (s: number) => `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}`;

  it("17 Superior Kibble alone: 98.7 %, level 224", () => {
    const r = tameWithFood(species("Bison"), DEFAULT_FOODS, 150, "Superior Kibble")!;
    expect([r.pieces, percent(r.effectiveness), r.tamedLevel]).toEqual([17, 98.7, 224]);
  });

  it("8 kibble then 81 vegetables: 2 h 27, 61 %, level 195", () => {
    const r = mix(8);
    expect(r.foods.map((f) => [f.name, f.pieces])).toEqual([["Superior Kibble", 8], ["Vegetables", 81]]);
    expect([hoursMinutes(r.seconds), percent(r.effectiveness), r.tamedLevel]).toEqual(["2 h 27", 61, 195]);
  });

  it("vegetables alone: 161, 4 h 01, 44.3 %, level 183", () => {
    const r = tameWithFood(species("Bison"), DEFAULT_FOODS, 150, "Vegetables")!;
    expect([r.pieces, hoursMinutes(r.seconds), percent(r.effectiveness), r.tamedLevel]).toEqual([161, "4 h 01", 44.3, 183]);
  });

  it("a maximum of the total or more is the main food alone", () => {
    const alone = tameWithFood(species("Bison"), DEFAULT_FOODS, 150, "Superior Kibble")!;
    for (const max of [17, 18, 500]) {
      const { foods, ...result } = mix(max);
      const { pieces, quantity, ...expected } = alone;
      expect(result).toEqual(expected);
      expect(foods).toEqual([
        { name: "Superior Kibble", pieces, quantity },
        { name: "Vegetables", pieces: 0, quantity: 1 },
      ]);
    }
  });

  it("the last food has no limit, whatever it is given", () => {
    const r = tameWithFoods(species("Bison"), DEFAULT_FOODS, 150, [{ name: "Vegetables", max: 3 }])!;
    expect(r.foods[0]!.pieces).toBe(161);
  });

  it("follows the server rates and the Sanguine Elixir", () => {
    const portions = [{ name: "Superior Kibble", max: 4 }, { name: "Vegetables" }];
    const plain = tameWithFoods(species("Bison"), DEFAULT_FOODS, 150, portions)!;
    const double = tameWithFoods(species("Bison"), DEFAULT_FOODS, 150, portions, { ...OFFICIAL_TAMING_RATES, tamingSpeed: 2 })!;
    // 4 kibble at x2 are worth 8 at x1, and half as many vegetables make up the rest
    expect(double.foods[1]!.pieces).toBe(Math.ceil(mix(8).foods[1]!.pieces / 2));
    const elixir = tameWithFoods(species("Bison"), DEFAULT_FOODS, 150, portions, OFFICIAL_TAMING_RATES, { sanguineElixir: true })!;
    expect(elixir.foods[1]!.pieces).toBeLessThan(plain.foods[1]!.pieces);
  });

  it("an awake species: no narcotics, one piece of the second food once the first one is short", () => {
    const awake = buildCatalog(ASA_SPECIES)
      .map((e) => findTamingSpecies(e.raw.blueprintPath))
      .find((s) => s && s.nonViolent && !s.violent && (s.eats?.length ?? 0) > 1 && tameWithFood(s, DEFAULT_FOODS, 100, s.eats![0]!, OFFICIAL_TAMING_RATES, { awake: true }))!;
    const [first, second] = awake.eats!;
    const alone = tameWithFood(awake, DEFAULT_FOODS, 100, first!, OFFICIAL_TAMING_RATES, { awake: true })!;
    const r = tameWithFoods(awake, DEFAULT_FOODS, 100, [{ name: first!, max: alone.pieces - 1 }, { name: second! }], OFFICIAL_TAMING_RATES, { awake: true })!;
    expect(r.foods[0]!.pieces).toBe(alone.pieces - 1);
    expect(r.foods[1]!.pieces).toBeGreaterThan(0);
    expect([r.narcotics, r.narcoberries, r.bioToxins, r.torporNeeded]).toEqual([0, 0, 0, 0]);
  });

  it("the Mantis takes 3 minutes per piece of each food", () => {
    const mantis = species("Mantis");
    const food = [...(mantis.eats ?? []), ...Object.keys(mantis.specialFoodValues ?? {})].find((f) => tameWithFood(mantis, DEFAULT_FOODS, 100, f))!;
    // twice the same one: each portion is timed on its own
    const r = tameWithFoods(mantis, DEFAULT_FOODS, 100, [{ name: food, max: 1 }, { name: food }])!;
    expect(r.foods[1]!.pieces).toBeGreaterThan(0);
    expect(r.seconds).toBe((r.foods[0]!.pieces + r.foods[1]!.pieces) * 180);
  });

  // made-up values: 100 affinity to get; once multiplied by the game's 4, one meal of Group gives 40
  // and one Single 10
  const made: TamingSpecies = {
    blueprintPath: "x",
    name: "X",
    violent: true,
    affinityNeeded0: 100,
    affinityIncreasePL: 0,
    foodConsumptionBase: 1,
    foodConsumptionMult: 1,
    tamingIneffectiveness: 1,
    torpor: [100, 0],
    eats: ["Group", "Single", "Crumb"],
  };
  const table: FoodTable = { Group: { a: 2, f: 1, q: 5 }, Single: { a: 2.5, f: 1 }, Crumb: { a: 0.7 / 4, f: 1 } };

  it("a food fed several at once counts in meals of that many", () => {
    const r = tameWithFoods(made, table, 1, [{ name: "Group", max: 1 }, { name: "Single" }])!;
    expect(r.foods).toEqual([
      { name: "Group", pieces: 1, quantity: 5 },
      { name: "Single", pieces: 6, quantity: 1 },
    ]);
  });

  it("a floating-point crumb left by a limited food asks for nothing more", () => {
    // 0.7 x 3 is 2.0999999999999996: without the tolerance, one more piece of the second food
    const s = { ...made, affinityNeeded0: 2.1 };
    const r = tameWithFoods(s, table, 1, [{ name: "Crumb", max: 3 }, { name: "Single" }])!;
    expect(r.foods[1]!.pieces).toBe(0);
  });

  it("is null for an empty list or a food the species does not eat", () => {
    expect(tameWithFoods(species("Bison"), DEFAULT_FOODS, 150, [])).toBeNull();
    expect(tameWithFoods(species("Bison"), DEFAULT_FOODS, 150, [{ name: "Superior Kibble", max: 1 }, { name: "Raw Meat" }])).toBeNull();
  });
});
