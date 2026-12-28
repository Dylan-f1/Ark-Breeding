import { describe, expect, it } from "vitest";
import { ASA_SPECIES } from "./species-data";
import { buildCatalog } from "./catalog";
import { speciesIdFromBlueprint } from "./creature";
import {
  bonusLevels,
  clampWeaponDamage,
  KNOCKOUT_WEAPONS,
  tamedLevel,
  totalTorpor,
  WEAPON_DAMAGE_MAX,
  WEAPON_DAMAGE_MIN,
  displayedTamingFoods,
  findFood,
  KIBBLE_TIERS,
  knockoutCounts,
  preferredKibble,
  OFFICIAL_TAMING_RATES,
  tameWithFood,
  tamingDisplay,
  tamingSupport,
  hasTrustedEffectiveness,
  type TamingSpecies,
} from "./taming";
import { DEFAULT_FOODS, TAMING_METHODS, findTamingMethod, findTamingSpecies } from "./taming-data";

const species = (name: string) => {
  const entry = buildCatalog(ASA_SPECIES).find((e) => e.label === name);
  const taming = entry && findTamingSpecies(entry.raw.blueprintPath);
  if (!taming) throw new Error(`no taming data for ${name}`);
  return taming;
};

const seconds = (hms: string) => hms.split(":").reduce((t, n) => t * 60 + Number(n), 0);

// Independent reference: the ARK wiki taming tables (ark.wiki.gg/wiki/Rex, /Triceratops, /Dodo),
// official rates, read on 2026-12-05. They are ASE tables, given to us as a model summary of the
// page, so they are a cross-check and not a proof: pieces are compared exactly, times to 1 s, torpor
// items to 1 (ASB's own rounding). Columns: level, food, pieces, time, narcotics, narcoberries, bio toxins.
type Row = [number, string, number, string, number, number, number];
const WIKI: Record<string, Row[]> = {
  Rex: [
    [1, "Raw Mutton", 5, "0:10:00", 0, 0, 0],
    [1, "Raw Prime Meat", 6, "0:12:00", 0, 0, 0],
    [1, "Raw Meat", 18, "0:36:00", 1, 2, 1],
    [30, "Raw Prime Meat", 14, "0:28:00", 0, 0, 0],
    [30, "Raw Meat", 40, "1:20:00", 31, 139, 16],
    [60, "Raw Mutton", 17, "0:34:00", 0, 0, 0],
    [60, "Raw Meat", 63, "2:06:00", 93, 397, 47],
    [150, "Raw Mutton", 35, "1:10:00", 0, 0, 0],
    [150, "Raw Prime Meat", 44, "1:28:00", 0, 0, 0],
    [150, "Raw Meat", 130, "4:20:00", 394, 1575, 197],
  ],
  Triceratops: [
    [30, "Mejoberry", 63, "0:28:22", 4, 19, 2],
    [30, "Berries", 94, "0:28:13", 4, 18, 2],
    [150, "Mejoberry", 213, "1:35:52", 72, 328, 36],
    [150, "Berries", 319, "1:35:43", 72, 327, 36],
  ],
  Dodo: [
    [150, "Mejoberry", 32, "0:06:25", 3, 10, 2],
    [150, "Berries", 48, "0:06:24", 3, 10, 2],
  ],
};

describe("tameWithFood against the wiki tables", () => {
  for (const [name, rows] of Object.entries(WIKI)) {
    for (const [level, food, pieces, time, narcotics, narcoberries, bioToxins] of rows) {
      it(`${name} level ${level} with ${food}`, () => {
        const r = tameWithFood(species(name), DEFAULT_FOODS, level, food)!;
        expect(r.pieces).toBe(pieces);
        expect(Math.abs(r.seconds - seconds(time))).toBeLessThanOrEqual(1);
        expect(Math.abs(r.narcotics - narcotics)).toBeLessThanOrEqual(1);
        expect(Math.abs(r.narcoberries - narcoberries)).toBeLessThanOrEqual(1);
        expect(Math.abs(r.bioToxins - bioToxins)).toBeLessThanOrEqual(1);
      });
    }
  }
});

// Kibble: same number of pieces as the wiki (Rex level 1: 3), but ASB's ASA data gives each piece a food
// value of 85.25 where the ASE table implies about 53.3, so 614 s instead of the wiki's 384 s. Dylan does
// not mind the gap (D-44): the page shows a single kibble, like any other food.
it("Rex level 1 needs 3 Exceptional Kibble, as in the wiki", () => {
  expect(tameWithFood(species("Rex"), DEFAULT_FOODS, 1, "Exceptional Kibble")!.pieces).toBe(3);
});

describe("the one kibble shown (D-44)", () => {
  const kibble = (name: string) => preferredKibble(species(name), DEFAULT_FOODS)?.name;
  it("is the lowest tier that gives the full affinity", () => {
    expect(kibble("Rex")).toBe("Exceptional Kibble");
    expect(kibble("Giganotosaurus")).toBe("Exceptional Kibble");
    expect(kibble("Quetzal")).toBe("Exceptional Kibble");
    expect(kibble("Raptor")).toBe("Simple Kibble");
    expect(kibble("Argentavis")).toBe("Superior Kibble");
    expect(kibble("Dodo")).toBe("Basic Kibble");
  });

  it("keeps the other foods and no other kibble, no generic one, no Augmented one", () => {
    for (const name of ["Rex", "Raptor", "Argentavis", "Dodo", "Quetzal", "Giganotosaurus"]) {
      const foods = displayedTamingFoods(species(name), DEFAULT_FOODS).map((f) => f.name);
      expect(foods.filter((f) => /kibble/i.test(f))).toHaveLength(1);
      expect(foods).not.toContain("Kibble");
      expect(foods.some((f) => /augmented/i.test(f))).toBe(false);
      expect(foods).toContain(preferredKibble(species(name), DEFAULT_FOODS)!.name);
    }
    const rex = displayedTamingFoods(species("Rex"), DEFAULT_FOODS).map((f) => f.name);
    expect(rex).toContain("Raw Meat");
  });

  it("gives every species of the catalog at most one kibble, always at its best affinity", () => {
    for (const entry of buildCatalog(ASA_SPECIES)) {
      const taming = findTamingSpecies(entry.raw.blueprintPath);
      if (!taming) continue;
      const foods = displayedTamingFoods(taming, DEFAULT_FOODS);
      const kibbles = foods.filter((f) => /kibble/i.test(f.name));
      expect(kibbles.length).toBeLessThanOrEqual(1);
      const tiers = KIBBLE_TIERS.flatMap((t) => findFood(taming, DEFAULT_FOODS, t) ?? []);
      if (tiers.length === 0) expect(kibbles).toHaveLength(0);
      else expect(kibbles[0]!.food.a).toBe(Math.max(...tiers.map((t) => t.a)));
    }
  });

  it("is null for a species that eats no kibble", () => {
    const none: TamingSpecies = { blueprintPath: "x", name: "X", eats: ["Raw Meat", "Kibble", "Exceptional Augmented Kibble"] };
    expect(preferredKibble(none, DEFAULT_FOODS)).toBeNull();
    expect(displayedTamingFoods(none, DEFAULT_FOODS).map((f) => f.name)).toEqual(["Raw Meat"]);
  });
});

describe("knockoutCounts against the wiki", () => {
  // hits: club, slingshot, bow, crossbow, dart, shocking dart (Rex L1, L150; Dodo L150)
  const counts = (name: string, level: number) => {
    const by = Object.fromEntries(knockoutCounts(species(name), level).map((w) => [w.id, w.count]));
    return [by.club, by.slingshot, by.bow, by.crossbow, by.dart, by["shocking-dart"]];
  };
  it("Rex level 1", () => expect(counts("Rex", 1)).toEqual([155, 64, 18, 10, 8, 4]));
  it("Rex level 150", () => expect(counts("Rex", 150)).toEqual([1541, 629, 172, 98, 70, 35]));
  it("Dodo level 150", () => expect(counts("Dodo", 150)).toEqual([30, 13, 4, 2, 2, 1]));
});

describe("knockoutCounts with the weapon damage (19/12/2026)", () => {
  const rex = () => species("Rex");
  const byId = (rows: { id: string; count: number }[]) => Object.fromEntries(rows.map((r) => [r.id, r.count]));
  const zone = () => Math.max(1, ...Object.values(rex().boneDamageAdjusters ?? {}));

  it("100 % everywhere gives the same counts as before", () => {
    const all100 = Object.fromEntries(KNOCKOUT_WEAPONS.map((w) => [w.id, 100]));
    expect(knockoutCounts(rex(), 150, 1, all100)).toEqual(knockoutCounts(rex(), 150));
    expect(knockoutCounts(rex(), 150).every((w) => w.damage === 100)).toBe(true);
    expect(byId(knockoutCounts(rex(), 150, zone(), all100))).toEqual(byId(knockoutCounts(rex(), 150, zone())));
  });

  it("200 % halves the hits, rounded up, for every weapon", () => {
    const base = byId(knockoutCounts(rex(), 150));
    const all200 = Object.fromEntries(KNOCKOUT_WEAPONS.map((w) => [w.id, 200]));
    const doubled = byId(knockoutCounts(rex(), 150, 1, all200));
    for (const w of KNOCKOUT_WEAPONS) expect(doubled[w.id], w.id).toBe(Math.ceil(base[w.id]! / 2));
  });

  it("200 % combined with the most sensitive body part", () => {
    // the first species of the catalog with a body part above ×1 (the Rex has none)
    const s = buildCatalog(ASA_SPECIES)
      .map((e) => findTamingSpecies(e.raw.blueprintPath))
      .find((t) => t && tamingSupport(t) === "calculable" && Math.max(1, ...Object.values(t.boneDamageAdjusters ?? {})) > 1)!;
    const z = Math.max(...Object.values(s.boneDamageAdjusters!));
    expect(z).toBeGreaterThan(1);
    const aimed = byId(knockoutCounts(s, 150, z));
    const both = byId(knockoutCounts(s, 150, z, { crossbow: 200, dart: 200 }));
    // aiming changes the counts, and the weapon damage comes on top of it
    expect(aimed.club).toBeLessThan(byId(knockoutCounts(s, 150)).club!);
    expect(both.crossbow).toBe(Math.ceil(aimed.crossbow! / 2));
    expect(both.dart).toBe(Math.ceil(aimed.dart! / 2));
    // the other weapons keep 100 %
    expect(both.bow).toBe(aimed.bow);
  });

  it("only the weapon given a percentage changes: Rex level 150, dart at 150 %", () => {
    const r = knockoutCounts(rex(), 150, 1, { dart: 150 });
    const dart = r.find((w) => w.id === "dart")!;
    expect(dart.damage).toBe(150);
    expect(dart.count).toBe(Math.ceil(totalTorpor(rex(), 150) / (221 * 1.5)));
    expect(dart.count).toBe(47);
    expect(byId(r).bow).toBe(172);
  });

  it("decimals are kept, out-of-range values are brought back between 1 and 1 000 %", () => {
    const at = (pct: number) => knockoutCounts(rex(), 150, 1, { dart: pct }).find((w) => w.id === "dart")!;
    expect(at(187.3).damage).toBe(187.3);
    expect(at(0).damage).toBe(WEAPON_DAMAGE_MIN);
    expect(at(5000).damage).toBe(WEAPON_DAMAGE_MAX);
    expect(at(Number.NaN).damage).toBe(100);
    expect(clampWeaponDamage(-3)).toBe(1);
  });
});

describe("level once tamed", () => {
  it("a level 150 tamed at 100 % comes out level 225 (+75)", () => {
    expect(bonusLevels(150, 1)).toBe(75);
    expect(tamedLevel(150, 1)).toBe(225);
  });

  it("bonus levels are rounded down and follow the effectiveness", () => {
    expect(tamedLevel(150, 0.99)).toBe(150 + Math.floor(148.5 / 2));
    expect(tamedLevel(1, 1)).toBe(1);
    expect(tamedLevel(150, 0)).toBe(150);
  });

  it("each food gives its own level: wild level + its bonus levels", () => {
    const rex = species("Rex");
    for (const { name } of displayedTamingFoods(rex, DEFAULT_FOODS)) {
      const r = tameWithFood(rex, DEFAULT_FOODS, 150, name)!;
      expect(r.tamedLevel, name).toBe(150 + r.bonusLevels);
      expect(r.tamedLevel, name).toBe(tamedLevel(150, r.effectiveness));
    }
  });
});

describe("tameWithFood rules", () => {
  const rex = () => species("Rex");

  it("a faster taming speed divides the pieces (x5)", () => {
    const rates = { ...OFFICIAL_TAMING_RATES, tamingSpeed: 5 };
    const one = tameWithFood(rex(), DEFAULT_FOODS, 150, "Raw Meat")!;
    const five = tameWithFood(rex(), DEFAULT_FOODS, 150, "Raw Meat", rates)!;
    expect(five.pieces).toBe(Math.ceil(one.pieces / 5));
  });

  it("the Sanguine Elixir lowers the affinity needed by 30 %", () => {
    const plain = tameWithFood(rex(), DEFAULT_FOODS, 150, "Raw Meat")!;
    const elixir = tameWithFood(rex(), DEFAULT_FOODS, 150, "Raw Meat", OFFICIAL_TAMING_RATES, { sanguineElixir: true })!;
    expect(elixir.pieces).toBeLessThan(plain.pieces);
    expect(elixir.pieces).toBeGreaterThanOrEqual(Math.floor(plain.pieces * 0.7));
  });

  it("effectiveness stays between 0 and 1 and bonus levels follow it", () => {
    const r = tameWithFood(rex(), DEFAULT_FOODS, 150, "Raw Meat")!;
    expect(r.effectiveness).toBeGreaterThan(0);
    expect(r.effectiveness).toBeLessThanOrEqual(1);
    expect(r.bonusLevels).toBe(Math.floor((150 * r.effectiveness) / 2));
  });

  it("a food the species does not eat gives nothing", () => {
    expect(tameWithFood(rex(), DEFAULT_FOODS, 30, "Mejoberry")).toBeNull();
    expect(tameWithFood(rex(), DEFAULT_FOODS, 30, "Not a food")).toBeNull();
  });

  it("the Mantis eats every 3 minutes, whatever its level", () => {
    const mantis = species("Mantis");
    const foods = [...(mantis.eats ?? []), ...Object.keys(mantis.specialFoodValues ?? {})];
    const r = foods.map((f) => tameWithFood(mantis, DEFAULT_FOODS, 100, f)).find((x) => x)!;
    expect(r.seconds).toBe(r.pieces * 180);
  });

  it("level 600 stays finite", () => {
    const r = tameWithFood(rex(), DEFAULT_FOODS, 600, "Raw Meat")!;
    expect(Number.isFinite(r.seconds) && Number.isFinite(r.narcotics)).toBe(true);
  });

  it("awake taming needs no narcotics", () => {
    const awake = Object.values(buildCatalog(ASA_SPECIES))
      .map((e) => findTamingSpecies(e.raw.blueprintPath))
      .find((s) => s && s.nonViolent && !s.violent && tamingSupport(s) === "calculable")!;
    const food = awake.eats!.find((f) => tameWithFood(awake, DEFAULT_FOODS, 100, f, OFFICIAL_TAMING_RATES, { awake: true }))!;
    const r = tameWithFood(awake, DEFAULT_FOODS, 100, food, OFFICIAL_TAMING_RATES, { awake: true })!;
    expect([r.narcotics, r.narcoberries, r.bioToxins, r.torporNeeded]).toEqual([0, 0, 0, 0]);
  });
});

describe("coverage of the catalog", () => {
  const entries = buildCatalog(ASA_SPECIES);
  const classify = (s: TamingSpecies | undefined) => (s ? tamingSupport(s) : "missing");

  it("puts every species in exactly one category and lists them", () => {
    const groups = { calculable: [] as string[], special: [] as string[], missing: [] as string[] };
    for (const e of entries) groups[classify(findTamingSpecies(e.raw.blueprintPath))].push(e.label);
    const total = groups.calculable.length + groups.special.length + groups.missing.length;
    expect(total).toBe(entries.length);
    expect(groups.calculable.length).toBeGreaterThan(100);
  });

  it("a calculable species has at least one food it can be tamed with", () => {
    for (const e of entries) {
      const s = findTamingSpecies(e.raw.blueprintPath);
      if (!s || tamingSupport(s) !== "calculable") continue;
      const ok = s.eats!.some((f) => tameWithFood(s, DEFAULT_FOODS, 50, f, OFFICIAL_TAMING_RATES, { awake: !s.violent }));
      expect(ok, e.label).toBe(true);
    }
  });

  // 32 with steps: the 8 creatures of Dragontopia ASB lacks joined the catalog with our own values (D-47, D-50)
  it("with the hand-written steps (D-42): 115 calculable, 32 with steps, no special, 40 missing", () => {
    const groups: Record<string, string[]> = { calculable: [], steps: [], special: [], missing: [] };
    for (const e of entries) groups[tamingDisplay(findTamingSpecies(e.raw.blueprintPath), findTamingMethod(e.id))]!.push(e.label);
    expect(Object.values(groups).flat()).toHaveLength(entries.length);
    // 115 with the Palaeoctopus and the Bison, whose food lists are ours (own-taming.test.ts)
    expect(groups.calculable).toHaveLength(115);
    expect(groups.steps).toHaveLength(32);
    // the Astral creatures, the only special ones, are left out of the catalog (D-39)
    expect(groups.special).toEqual([]);
    expect(groups.missing).toHaveLength(40);
  });

  it("a method wins over ASB's values: Umbra is never computed", () => {
    const umbra = entries.find((e) => e.label === "Umbra")!;
    expect(tamingDisplay(findTamingSpecies(umbra.raw.blueprintPath), findTamingMethod(umbra.id))).toBe("steps");
  });

  it("effectiveness is only trusted when the species has an ineffectiveness", () => {
    const acro = entries.find((e) => e.label === "Acrocanthosaurus");
    const s = acro && findTamingSpecies(acro.raw.blueprintPath);
    if (s) expect(hasTrustedEffectiveness(s)).toBe((s.tamingIneffectiveness ?? 0) > 0);
  });
});

describe("hand-written taming steps (D-42)", () => {
  const catalogIds = new Set(buildCatalog(ASA_SPECIES).map((e) => e.id));
  const asbIds = new Set(ASA_SPECIES.map((s) => speciesIdFromBlueprint(s.blueprintPath)));

  it("each method has its own id", () => {
    expect(new Set(TAMING_METHODS.map((m) => m.id)).size).toBe(TAMING_METHODS.length);
  });

  it.each(TAMING_METHODS.map((m) => [m.name, m] as const))("%s: steps, a wiki source and the day it was read", (_, m) => {
    if (m.kind === "not-tameable") expect(m.steps).toHaveLength(0);
    else expect(m.steps.length).toBeGreaterThanOrEqual(3);
    expect(m.summary.length).toBeGreaterThan(10);
    expect(m.sources.length).toBeGreaterThan(0);
    for (const s of m.sources) expect(s.url).toMatch(/^https:\/\/ark\.wiki\.gg\/wiki\/[^\s]+$/);
    expect(m.consulted).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("a species of the catalog, or a new one that ASB does not have yet", () => {
    // new creatures are shown as confirmed only once Dylan has confirmed them in game
    const unconfirmed = ["Drathorak"];
    for (const m of TAMING_METHODS) {
      if (m.notInAsb) {
        expect(asbIds.has(m.id), `${m.name} is in ASB now: move it to the catalog`).toBe(false);
        expect(m.toConfirm, m.name).toBe(unconfirmed.includes(m.name));
      } else expect(catalogIds.has(m.id), m.name).toBe(true);
    }
  });

  // confirmed by Dylan on 28/12/2026: they are given their offering (the "tablette") and nothing else
  it.each(["Vitryon", "Pyraxus", "Nanuqo", "Silvanor"])("%s: nothing to give but its tablet", (name) => {
    const m = TAMING_METHODS.find((x) => x.name === name)!;
    expect(m.items).toBeUndefined();
    expect(m.itemsNote).toBe("Aucune nourriture : il lui faut seulement sa tablette (l'offrande).");
    expect(m.steps.join(" ")).toContain("tablette");
  });

  it("names the things to give where the steps are clear about them", () => {
    const items = (name: string) => TAMING_METHODS.find((x) => x.name === name)!.items;
    expect(items("Umbra")).toEqual(["Extraordinary Kibble", "Cooked Lamb Chop"]);
    expect(items("Lumina")).toEqual(["Superior Kibble"]);
    expect(items("Qilin")).toEqual(["Rockarrot", "Vegetables", "Berries", "Archelon Algae (ASA)"]);
    expect(items("Zuffin")).toEqual(["Raw Meat", "Cooked Meat", "Raw Prime Meat", "Cooked Prime Meat", "Raw Mutton", "Cooked Lamb Chop"]);
    expect(items("Tidepup (Small)")).toEqual(["Cooked Lamb Chop", "Raw Meat", "Raw Mutton", "Simple Kibble"]);
    for (const season of ["Autumn", "Spring", "Summer", "Winter"]) expect(items(`Drakeling (${season})`)).toEqual(["Exceptional Kibble"]);
  });

  it("dates from 28/12/2026 the sheets completed from the wiki, and only them", () => {
    const updated = TAMING_METHODS.filter((m) => m.consulted === "2026-12-28").map((m) => m.name);
    expect(updated.sort()).toEqual(["Drathorak", "Nanuqo", "Qilin", "Silvanor", "Vitryon", "Zuffin"]);
  });

  it("the 11 creatures of Dragontopia have their steps", () => {
    // all in the catalog now (ASB's values, or ours: D-47, D-50); only the boss is not in ASB
    expect(TAMING_METHODS.filter((m) => m.notInAsb).map((m) => m.name)).toEqual(["Drathorak"]);
    const dragontopiaNames = ["Gargantar", "Khoron", "Lumina", "Nanuqo", "Pyraxus", "Qilin", "Silvanor", "Umbra", "Vitryon", "Xeranox", "Zuffin"];
    const dragontopia = TAMING_METHODS.filter((m) => dragontopiaNames.includes(m.name));
    expect(dragontopia.map((m) => m.name).sort()).toEqual(
      ["Gargantar", "Khoron", "Lumina", "Nanuqo", "Pyraxus", "Qilin", "Silvanor", "Umbra", "Vitryon", "Xeranox", "Zuffin"],
    );
  });
});

// ARK wiki, page « Drathorak », read on 28/12/2026
describe("EF-29 Drathorak : le boss de Dragontopia", () => {
  const drathorak = findTamingMethod("TitanDragon_Character_BP")!;

  it("is a boss to beat, not in ASB, with no food and no picture", () => {
    expect(drathorak.name).toBe("Drathorak");
    expect(drathorak.kind).toBe("boss");
    expect(drathorak.notInAsb).toEqual({ dlc: "Dragontopia", released: "2026-12-10", breedingUnknown: true });
    expect(drathorak.items).toBeUndefined();
    expect(drathorak.image).toBeUndefined();
    expect(drathorak.sources).toEqual([{ title: "Drathorak", url: "https://ark.wiki.gg/wiki/Drathorak" }]);
  });

  it("is to confirm in game: the wiki page is still being written", () => {
    expect(drathorak.toConfirm).toBe(true);
  });

  it("asks the wiki's tribute and gives its chance, per difficulty", () => {
    const rows = drathorak.tribute!.rows;
    expect(rows.map((r) => [r.difficulty, r.playerLevel, r.chance])).toEqual([
      ["Gamma", 55, 25],
      ["Bêta", 70, 50],
      ["Alpha", 95, 75],
    ]);
    expect(rows.map((r) => r.items)).toEqual([
      ["3 cristaux d'alchimie corrompus", "25 lingots d'or", "5 écailles de Zuffin", "5 écailles de Qilin", "5 écailles de Silvanor"],
      [
        "8 cristaux d'alchimie corrompus",
        "50 lingots d'or",
        "10 écailles de Pyraxus",
        "10 écailles de Lumina",
        "10 écailles de Nanuqo",
        "10 écailles de Vitryon",
      ],
      [
        "15 cristaux d'alchimie corrompus",
        "100 lingots d'or",
        "10 écailles d'Umbra",
        "10 écailles de Xeranox",
        "5 écailles de quartz de Khoron",
        "5 écailles toxiques de Khoron",
      ],
    ]);
    expect(drathorak.tribute!.note).toBe("En solo, la chance est de 100 %.");
  });
});
