// Taming values from ARK Smart Breeding (MIT, see ../data/ASB-LICENSE.txt).
// Own entry point (`@ark-breeding/core/taming-data`), like species-data: the library never loads it.
import data from "../data/taming-asa.json";
import type { FoodTable, TamingSpecies } from "./taming";

export const DEFAULT_FOODS: FoodTable = data.defaultFoods;

const byBlueprint = new Map((data.species as TamingSpecies[]).map((s) => [s.blueprintPath, s]));

/** The taming values of a species of the catalog, found by its blueprint. */
export const findTamingSpecies = (blueprintPath: string): TamingSpecies | undefined => byBlueprint.get(blueprintPath);

export const TAMING_DATA_VERSION = { source: data.source, foodVersion: data.foodVersion };
