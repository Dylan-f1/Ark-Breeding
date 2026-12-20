// D-47 (first step of D-43, stage 3): species values computed by us, from exports of the game and
// readings with the Tek binoculars, for creatures ASB does not have. Same format and same formulas
// as the ASB values (species.ts, stat-value.ts). If ASB publishes one of these blueprints, ours are
// kept and the witness test (own-species.test.ts) fails until the difference is explained (D-43).
//
// Every number says where it comes from: "measured" (which exports) or "hypothesis" (copied from
// which species, because the readings cannot tell it). Nothing is guessed silently.

import type { RawSpecies } from "./species";

/**
 * Vitryon (Dragontopia, 10/12/2026). Measured on three creatures tamed in the wild by Dylan on Way of
 * Survivors (official stat multipliers), exported on 20/12/2026 (`test-data/vitryon/`), with the
 * levels read with the Tek binoculars (health, stamina, oxygen, food, weight, melee):
 *  - F Vitryon 1, level 264: wild 44 33 37 37 32 26, 54 domestic levels in melee;
 *  - F Vitryon 2, level 225: wild 32 44 40 28 48 32, none domestic;
 *  - M Vitryon 1, level 202: wild 45 29 28 32 40 27, none domestic.
 * No imprinting, no mutation. Hypotheses are the values of Lumina and Umbra (ASB), the closest
 * Dragontopia dragons, which share all of them (Gargantar too, except the bases).
 *
 * Not measured at all: incubation, maturation, mating interval, egg temperature (no `breeding`
 * object, `breedingTimesUnknown` instead), colour regions (none).
 */
const VITRYON: RawSpecies = {
  blueprintPath: "/Game/Dragontopia/Dragons/Classic/Crystal/ClassicDragon_Crystal_Character_BP.ClassicDragon_Crystal_Character_BP",
  name: "Vitryon",
  fullStatsRaw: [
    // Health. Base 950 and +15 % per wild level (142.5): measured, a straight line through the 3
    // exports (950.07 + 142.5 × wild). Base × tamed health multiplier = 950 is what is measured; the
    // multiplier itself is a hypothesis (1, as Lumina). Ta 0.5 (× 0.14 official = the 0.07 left over):
    // measured, as Lumina. Tm 0: measured (no effectiveness in the value). Dom 0.108: hypothesis, not
    // measured (Lumina, Umbra, Gargantar).
    [950, 0.15, 0.108, 0.5, 0],
    // Stamina. Base 775, +6 % per wild level (46.5): measured on the 3 exports. Ta, Tm 0: measured.
    // Dom 0.05: hypothesis, not measured (Lumina, Umbra).
    [775, 0.06, 0.05, 0, 0],
    // Torpidity. Base 750, +6 % per wild level (45), Ta 0.5: measured (750.5 + 45 × total wild level
    // on the 3 exports). Never levelled.
    [750, 0.06, 0, 0.5, 0],
    // Oxygen. Base 200, +10 % per wild level (20): measured. Dom 0.1: hypothesis, not measured (Lumina).
    [200, 0.1, 0.1, 0, 0],
    // Food. Base 1650, +10 % per wild level (165): measured. No taming bonus at all (the values are
    // round, no +0.15 as on the species of D-40): measured. Dom 0.1: hypothesis, not measured (Lumina).
    [1650, 0.1, 0.1, 0, 0],
    null, // water
    null, // temperature
    // Weight. Base 450, +2 % per wild level (9): measured. Dom 0.04: hypothesis, not measured (Lumina).
    [450, 0.02, 0.04, 0, 0],
    // Melee. Base 100 %: hypothesis (every species). +5 % per wild level: hypothesis (Lumina, Umbra,
    // Gargantar). With them, F Vitryon 2 and M Vitryon 1 (no domestic level) give Tm × TE = 0.4 and
    // Ta = −0.25 on both, exactly Lumina's values, so TE = 1 (100 %) for both; Tm and TE are only
    // measured as their product. Dom 0.12: measured on F Vitryon 1 alone (54 levels, TE 1 assumed as
    // for the other two); Lumina has 0.1.
    [1, 0.05, 0.12, -0.25, 0.4],
    // Speed: not levelled, 100 % in the 3 exports. Dom 0.01: hypothesis, not measured (Lumina).
    [1, 0, 0.01, 0, 0],
    null, // fortitude
    null, // crafting
  ],
  // Displayed stats, wild-level exceptions (speed), imprinting share, flyer: hypothesis (Lumina).
  displayedStats: 927,
  skipWildLevelStats: 512,
  statImprintMult: [0.2, 0, 0.2, 0, 0.2, 0.2, 0, 0.2, 0.2, 0, 0, 0],
  isFlyer: true,
  breedingTimesUnknown: true,
};

/** Our values, in the format of the ASB data. */
export const OWN_SPECIES: readonly RawSpecies[] = [VITRYON];

/**
 * ASB's species plus ours, one entry per blueprint: where ASB has the same blueprint, ours replaces it
 * (the witness test then says how they differ).
 */
export function withOwnSpecies(asb: readonly RawSpecies[], own: readonly RawSpecies[] = OWN_SPECIES): RawSpecies[] {
  const ours = new Map(own.map((s) => [s.blueprintPath, s]));
  const merged = asb.map((s) => ours.get(s.blueprintPath) ?? s);
  const inAsb = new Set(asb.map((s) => s.blueprintPath));
  return [...merged, ...own.filter((s) => !inAsb.has(s.blueprintPath))];
}
