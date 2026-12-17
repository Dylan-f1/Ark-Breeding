import { displayedTamingFoods, tameWithFood, type FoodResult, type FoodTable, type TamingFood, type TamingOptions, type TamingRates, type TamingSpecies } from "@ark-breeding/core";

export interface FoodRow {
  name: string;
  food: TamingFood;
  result: FoodResult;
  /** Values ASB marks as unconfirmed (Archelon Algae): shown with « à confirmer en jeu ». */
  unconfirmed: boolean;
  /** Fastest of the confirmed foods (an unconfirmed value never wins). */
  fastest: boolean;
}

/** Every food shown for the species (a single kibble, D-44), fastest first. */
export function foodRows(species: TamingSpecies, defaults: FoodTable, level: number, rates: TamingRates, options: TamingOptions): FoodRow[] {
  const rows = displayedTamingFoods(species, defaults)
    .flatMap(({ name, food }) => {
      const result = tameWithFood(species, defaults, level, name, rates, options);
      return result ? [{ name, food, result, unconfirmed: !!food.u, fastest: false }] : [];
    })
    .sort((a, b) => a.result.seconds - b.result.seconds);
  const best = rows.find((r) => !r.unconfirmed);
  if (best) best.fastest = true;
  return rows;
}
