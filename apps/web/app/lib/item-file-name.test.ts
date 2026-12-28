import { describe, expect, it } from "vitest";
import { itemNameFromFile } from "./item-file-name";
import { ITEM_ICONS, MISSING_ITEM_ICONS } from "./item-icons";

const KNOWN = [...Object.keys(ITEM_ICONS), ...MISSING_ITEM_ICONS];

describe("itemNameFromFile", () => {
  it.each([
    ["Cooked Prime Meat", "Cooked Prime Meat"],
    ["Cooked_Prime_Meat", "Cooked Prime Meat"],
    ["300px-Cooked_Prime_Meat", "Cooked Prime Meat"],
    ["cooked_prime_meat", "Cooked Prime Meat"],
    ["Archelon_Algae", "Archelon Algae (ASA)"],
    ["40px-Archelon_Algae_(ASA)", "Archelon Algae (ASA)"],
    // two known items share this name once the parenthesis is gone
    ["Plant_Species_Z_Seed", "Plant Species Z Seed"],
    ["300px-Plant_Species_Z_Seed_(SpeedHack)", "Plant Species Z Seed (SpeedHack)"],
    ["Plant_Species_Z_Seed_(ASA)", "Plant Species Z Seed"],
  ])("reads %s as %s", (file, name) => {
    expect(itemNameFromFile(file, KNOWN)).toBe(name);
  });

  it("gives null for an unknown file, or one that two items could be", () => {
    expect(itemNameFromFile("Not_A_Food", KNOWN)).toBeNull();
    expect(itemNameFromFile("Seed", ["Seed (Blue)", "Seed (Red)"])).toBeNull();
  });

  it("reads every known name back from its wiki file name", () => {
    for (const name of KNOWN) expect(itemNameFromFile(`300px-${name.replaceAll(" ", "_")}`, KNOWN), name).toBe(name);
  });
});
