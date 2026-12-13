import { tameWithFood, tamingFoods, type FoodResult, type FoodTable, type TamingFood, type TamingOptions, type TamingRates, type TamingSpecies } from "@ark-breeding/core";

export interface FoodRow {
  name: string;
  food: TamingFood;
  result: FoodResult;
  /** Kibble times and values ASB marks as unconfirmed: shown with « à confirmer en jeu ». */
  unconfirmed: boolean;
  /** Fastest of the confirmed foods (a kibble time is not a promise, so it never wins). */
  fastest: boolean;
}

/** Every food the species takes, fastest first. */
export function foodRows(species: TamingSpecies, defaults: FoodTable, level: number, rates: TamingRates, options: TamingOptions): FoodRow[] {
  const rows = tamingFoods(species, defaults)
    .flatMap(({ name, food }) => {
      const result = tameWithFood(species, defaults, level, name, rates, options);
      return result ? [{ name, food, result, unconfirmed: !!food.u || /kibble/i.test(name), fastest: false }] : [];
    })
    .sort((a, b) => a.result.seconds - b.result.seconds);
  const best = rows.find((r) => !r.unconfirmed);
  if (best) best.fastest = true;
  return rows;
}
