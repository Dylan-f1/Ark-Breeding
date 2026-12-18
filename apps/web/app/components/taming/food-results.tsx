import { displayedTamingFoods, tameWithFood, type FoodResult, type FoodTable, type TamingFood, type TamingOptions, type TamingRates, type TamingSpecies } from "@ark-breeding/core";

export interface FoodRow {
  name: string;
  food: TamingFood;
  result: FoodResult;
  /** The quickest of the foods shown. */
  fastest: boolean;
}

/** Every food shown for the species (a single kibble, D-44), fastest first. */
export function foodRows(species: TamingSpecies, defaults: FoodTable, level: number, rates: TamingRates, options: TamingOptions): FoodRow[] {
  const rows = displayedTamingFoods(species, defaults)
    .flatMap(({ name, food }) => {
      const result = tameWithFood(species, defaults, level, name, rates, options);
      return result ? [{ name, food, result, fastest: false }] : [];
    })
    .sort((a, b) => a.result.seconds - b.result.seconds);
  if (rows[0]) rows[0].fastest = true;
  return rows;
}
