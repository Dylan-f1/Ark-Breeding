// A number of one food (the kibble), then another one to finish (EF-29). What is pure: the plan the
// page shows, the bounds of the number and the link.
import { tameWithFoods, type FoodTable, type TamedResult, type TamingOptions, type TamingRates, type TamingSpecies } from "@ark-breeding/core";
import type { FoodRow } from "./food-results";

export interface MixPlan {
  /** Pieces of the main food when it is given alone. */
  total: number;
  /** The number on screen: what was chosen, never above the total. */
  count: number;
  /** The second food and its pieces; null while the main food is given alone. */
  filler: { name: string; pieces: number; quantity: number } | null;
  /** What the page shows: time, torpor, effectiveness, level. */
  result: TamedResult;
}

/**
 * `count` is what the player chose (null: everything). It is not rewritten when the total goes under
 * it: a higher level brings the mix back. `rows` are ranked: the first other one fills by default.
 */
export function mixPlan(
  species: TamingSpecies,
  defaults: FoodTable,
  level: number,
  rates: TamingRates,
  options: TamingOptions,
  rows: readonly FoodRow[],
  current: FoodRow,
  count: number | null,
  fillerName: string | null,
): MixPlan {
  const total = current.result.pieces;
  const alone: MixPlan = { total, count: total, filler: null, result: current.result };
  if (count === null || count >= total) return alone;
  const others = rows.filter((r) => r.name !== current.name);
  const filler = others.find((r) => r.name === fillerName) ?? others[0];
  if (!filler) return alone;
  const mix = tameWithFoods(species, defaults, level, [{ name: current.name, max: count }, { name: filler.name }], rates, options);
  return mix ? { total, count, filler: mix.foods[1]!, result: mix } : alone;
}

/** A typed number brought back between 1 and the total; null (everything) for an empty field or the total. */
export function chosenCount(text: string, total: number): number | null {
  const typed = Number.parseInt(text, 10);
  if (!Number.isFinite(typed)) return null;
  const count = Math.max(1, typed);
  return count < total ? count : null;
}

/** The mix in the address of the page. */
export function mixParams(food: string, plan: MixPlan): Record<string, string> {
  return plan.filler ? { nourriture: food, nombre: String(plan.count), complement: plan.filler.name } : {};
}

/** The mix of a shared link; `foods` are those of its species. Anything unknown is ignored. */
export function parseMix(params: URLSearchParams, foods: readonly string[]): { food: string; count: number; filler: string | null } | null {
  const food = params.get("nourriture");
  const count = params.get("nombre");
  if (!food || !foods.includes(food) || !count || !/^[1-9]\d{0,5}$/.test(count)) return null;
  const filler = params.get("complement");
  return { food, count: Number(count), filler: filler && filler !== food && foods.includes(filler) ? filler : null };
}
