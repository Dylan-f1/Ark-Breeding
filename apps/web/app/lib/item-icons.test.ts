import { existsSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildCatalog, displayedTamingFoods, tamingSupport } from "@ark-breeding/core";
import { ASA_SPECIES } from "@ark-breeding/core/species-data";
import { DEFAULT_FOODS, findTamingSpecies } from "@ark-breeding/core/taming-data";
import { describe, expect, it } from "vitest";
import { ITEM_ICONS, MISSING_ITEM_ICONS, itemIcon } from "./item-icons";

const DIR = fileURLToPath(new URL("../../public/items/", import.meta.url));

/** Objets montrés en plus des nourritures : narcotiques, poissons, croquettes, etc. */
const OTHER_ITEMS = [
  "Narcotic", "Narcoberry", "Bio Toxin", "Ascerbic Mushroom",
  "Raw Prime Fish Meat", "Raw Fish Meat", "Cooked Fish Meat", "Cooked Prime Fish Meat",
  "Simple Kibble", "Superior Kibble", "Exceptional Kibble", "Extraordinary Kibble",
  "Rockarrot", "Vegetables", "Berries", "Archelon Algae (ASA)",
  "Raw Meat", "Raw Mutton", "Cooked Lamb Chop",
];

function shownItems(): string[] {
  const names = new Set(OTHER_ITEMS);
  for (const entry of buildCatalog(ASA_SPECIES)) {
    const species = findTamingSpecies(entry.raw.blueprintPath);
    if (!species || tamingSupport(species) !== "calculable") continue;
    for (const { name } of displayedTamingFoods(species, DEFAULT_FOODS)) names.add(name);
  }
  return [...names].sort();
}

describe("item icons", () => {
  it("lists every shown item once, with an icon or as missing", () => {
    expect([...Object.keys(ITEM_ICONS), ...MISSING_ITEM_ICONS].sort()).toEqual(shownItems());
  });

  it("has exactly the files of the table, each under 8 kB", () => {
    const files = Object.values(ITEM_ICONS).map((slug) => `${slug}.webp`);
    expect(existsSync(DIR)).toBe(true);
    expect(readdirSync(DIR).sort()).toEqual(files.sort());
    for (const file of files) expect(statSync(DIR + file).size, file).toBeLessThan(8 * 1024);
  });

  it("names the files in lower case with dashes", () => {
    for (const slug of Object.values(ITEM_ICONS)) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("gives the path of an icon, or null", () => {
    expect(itemIcon("Raw Mutton")).toBe("/items/raw-mutton.webp");
    for (const name of [...MISSING_ITEM_ICONS, "Not a food", "constructor"]) expect(itemIcon(name), name).toBeNull();
  });
});
