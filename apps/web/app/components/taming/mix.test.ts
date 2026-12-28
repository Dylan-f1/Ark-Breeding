import { OFFICIAL_TAMING_RATES, type TamingSpecies } from "@ark-breeding/core";
import { DEFAULT_FOODS, findTamingSpecies } from "@ark-breeding/core/taming-data";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { foodRows } from "./food-results";
import { chosenCount, mixParams, mixPlan, parseMix } from "./mix";
import { FoodPanel, rankRows } from "./panels";

const BISON = "/Game/ASA/Dinos/Bison/Bison_Character_BP.Bison_Character_BP";
const bison: TamingSpecies = findTamingSpecies(BISON)!;
const rows = rankRows(foodRows(bison, DEFAULT_FOODS, 150, OFFICIAL_TAMING_RATES, {}));
const kibble = rows.find((r) => r.name === "Superior Kibble")!;
const plan = (count: number | null, filler: string | null = "Vegetables", level = 150) => {
  const at = level === 150 ? rows : rankRows(foodRows(bison, DEFAULT_FOODS, level, OFFICIAL_TAMING_RATES, {}));
  return mixPlan(bison, DEFAULT_FOODS, level, OFFICIAL_TAMING_RATES, {}, at, at.find((r) => r.name === "Superior Kibble")!, count, filler);
};

describe("EF-29 mix: what the page shows", () => {
  it("gives everything by default: the food alone, no second one", () => {
    expect(plan(null)).toEqual({ total: 17, count: 17, filler: null, result: kibble.result });
  });

  it("completes a smaller number with the chosen food, or the first other one of the ranking", () => {
    expect(plan(8)).toMatchObject({ total: 17, count: 8, filler: { name: "Vegetables", pieces: 81 } });
    expect(plan(8, null).filler!.name).toBe(rows.find((r) => r !== kibble)!.name);
    // the main food cannot complete itself
    expect(plan(8, "Superior Kibble").filler!.name).not.toBe("Superior Kibble");
  });

  it("is bounded by the total without forgetting the number: it mixes again at a higher level", () => {
    const low = plan(8, "Vegetables", 1);
    expect(low.total).toBeLessThan(8);
    expect(low).toMatchObject({ count: low.total, filler: null });
    expect(plan(8, "Vegetables", 150).filler).not.toBeNull();
  });
});

describe("EF-29 mix: the number typed", () => {
  it("goes from 1 to the total, and the total or nothing means everything", () => {
    expect(chosenCount("8", 17)).toBe(8);
    expect(chosenCount("0", 17)).toBe(1);
    expect(chosenCount("-3", 17)).toBe(1);
    for (const text of ["17", "400", "", "x"]) expect(chosenCount(text, 17), text).toBeNull();
    expect(chosenCount("1", 1)).toBeNull();
  });
});

describe("EF-29 mix: the link", () => {
  const names = rows.map((r) => r.name);
  const parse = (query: string) => parseMix(new URLSearchParams(query), names);

  it("is written only while mixing, and read back", () => {
    expect(mixParams("Superior Kibble", plan(null))).toEqual({});
    const written = mixParams("Superior Kibble", plan(8));
    expect(written).toEqual({ nourriture: "Superior Kibble", nombre: "8", complement: "Vegetables" });
    expect(parseMix(new URLSearchParams(written), names)).toEqual({ food: "Superior Kibble", count: 8, filler: "Vegetables" });
  });

  it("ignores what it does not know", () => {
    expect(parse("nourriture=Raw+Meat&nombre=8")).toBeNull();
    expect(parse("nombre=8")).toBeNull();
    for (const count of ["", "0", "-2", "1.5", "8x", "1e3", "1234567"]) expect(parse(`nourriture=Vegetables&nombre=${count}`), count).toBeNull();
    expect(parse("nourriture=Vegetables&nombre=8&complement=Raw+Meat")?.filler).toBeNull();
    expect(parse("nourriture=Vegetables&nombre=8&complement=Vegetables")?.filler).toBeNull();
    // an old link with "viser" is read as if it had none
    expect(parse("viser=1")).toBeNull();
  });
});

describe("EF-29 mix: the food panel", () => {
  const render = (count: number | null, list = rows, current = kibble) =>
    renderToStaticMarkup(
      createElement(FoodPanel, {
        rows: list,
        current,
        species: bison,
        title: "Nourriture",
        plan: list === rows ? plan(count) : mixPlan(bison, DEFAULT_FOODS, 150, OFFICIAL_TAMING_RATES, {}, list, current, count, null),
        onPick: () => {},
        onCount: () => {},
        onFiller: () => {},
      }),
    );
  const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");
  const field = (html: string) => html.match(/<input[^>]*name="combien"[^>]*>/)![0];

  it("starts with everything: 17 / 17, no second food", () => {
    const html = render(null);
    expect(field(html)).toContain('value="17"');
    expect(text(html)).toContain("sur 17");
    expect(html).not.toContain("Je complète avec");
    expect(html).not.toContain("<select");
    expect(text(html)).toContain("la plus efficace");
  });

  it("shows the second food and its number as soon as the count is smaller", () => {
    const html = render(8);
    expect(field(html)).toContain('value="8"');
    expect(text(html)).toContain("Je complète avec");
    expect(text(html)).toContain("Il t'en faut 81 Légumes");
    expect(text(html)).toContain("2 h 27");
    expect(text(html)).toContain("Niveau 195");
    // said of a food alone only
    expect(text(html.slice(0, html.indexOf("<fieldset")))).not.toMatch(/la plus efficace|le plus rapide/);
    // the main food is not offered as its own complement
    const options = [...html.matchAll(/<option[^>]*value="([^"]*)"/g)].map((m) => m[1]);
    expect(options).toHaveLength(rows.length - 1);
    expect(options).not.toContain("Superior Kibble");
  });

  it("has no number to set for a species with a single food", () => {
    const html = render(null, [kibble]);
    expect(html).not.toContain('name="combien"');
    expect(text(html)).toContain("À donner 17");
  });
});
