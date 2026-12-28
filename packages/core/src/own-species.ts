// D-47 (first step of D-43, stage 3): species values computed by us, from exports of the game and
// readings with the Tek binoculars, for creatures ASB does not have. Same format and same formulas
// as the ASB values (species.ts, stat-value.ts). If ASB publishes one of these blueprints, ours are
// kept and the witness test (own-species.test.ts) fails until the difference is explained (D-43).
//
// Every number says where it comes from: "measured" (which exports), "wiki" (D-50: the stats table
// of the creature's page on the ARK wiki, ark.wiki.gg, CC BY-NC-SA 4.0), "wikily.gg" (breeding, see
// below) or "hypothesis, not measured" (copied from which species, because no source tells it).
// Nothing is guessed silently. A reading in game always wins over the wiki (D-50: see the melee of
// the Vitryon).
//
// Reading the wiki's `CreatureStats` table in the ASB format [base, wild, dom, Ta, Tm] (checked on the
// Vitryon, whose measured values it gives, and on Lumina, which ASB has):
//  - `<stat>1` is the base, `<stat>IncW` the wild gain, `<stat>IncD` the domestic gain,
//    `<stat>TamingBonusAdd` Ta and `<stat>TamingBonusMult` Tm; an empty or absent field is 0;
//  - melee and speed: the base is 1 (100 %) as for every species. The wiki's `damage1` is the damage
//    of the attack (64 for the Vitryon) and `speed1` is shown in % (100): neither is the stat's base;
//  - torpidity has no `torporIncD` (never levelled): dom 0;
//  - the wiki gives no tamed health multiplier: none is set (1). For the Vitryon it is confirmed: the
//    wild base of the wiki (950) is the tamed base measured on the exports.
//  - `foodTamingBonusMult = 0.15` (Zuffin only) is the old way of the food bonus: since patch 97 the
//    game adds a flat 0.15 instead (D-40, corrections.ts), so it is written as Ta 0.15, Tm 0 (not
//    measured on a Zuffin). corrections.ts only rewrites the ASB data, not ours.
//
// Not in the wiki's table, the same for all eight: displayed stats (927: health, stamina, torpidity,
// oxygen, food, weight, melee, speed), wild-level exceptions (512: speed), imprinting share per stat:
// hypothesis, not measured, copied from Lumina, Umbra and Gargantar (ASB), the Dragontopia creatures
// ASB has, which all share them. `isFlyer`: the wiki puts all eight in the group "Aerial", not measured;
// it only matters on a server that allows speed levelling. Not known at all: colour regions (none).
// Every one of them breeds (`breedable = Yes` on its wiki page). No `variants`: the wiki's "Variants"
// lists the other elemental dragons, not variants in ASB's sense.
//
// Breeding (`breeding`), at the official rates: incubation, maturation and egg temperature come from
// wikily.gg (the creature's /information page, read on 28/12/2026), not measured in game. Check of
// the source: for Umbra, Lumina, Gargantar and Palaeoctopus it gives exactly ASB's times and egg
// temperatures. It shows whole hours, minutes and seconds: the decimals of 17998.5601 and 333333.333
// are ASB's figures for the same durations. The mating interval is not in that source: hypothesis, not measured, copied from
// Umbra, Lumina and Gargantar (ASB). A species whose times are not known gets no `breeding` object
// but `breedingTimesUnknown` instead (D-49).

import type { RawSpecies } from "./species";

/** What the wiki does not give, the same for the eight (see above): hypothesis, not measured. */
const DRAGONTOPIA_COMMON = {
  displayedStats: 927,
  skipWildLevelStats: 512,
  statImprintMult: [0.2, 0, 0.2, 0, 0.2, 0.2, 0, 0.2, 0.2, 0, 0, 0],
  isFlyer: true,
} satisfies Partial<RawSpecies>;

/**
 * Times in seconds, egg temperature in °C (sources at the top of this file). Incubation 4 h 59 min 58 s;
 * maturation 3 d 20 h 35 min 33 s unless another one is given.
 */
function eggBreeding(eggTempMin: number, eggTempMax: number, maturationTime = 333333.333): NonNullable<RawSpecies["breeding"]> {
  return {
    gestationTime: 0,
    incubationTime: 17998.5601, // wikily.gg, ASB's exact figure for the witnesses
    maturationTime, // wikily.gg
    matingCooldownMin: 64800, // hypothesis: Umbra, Lumina, Gargantar (ASB)
    matingCooldownMax: 172800, // hypothesis: Umbra, Lumina, Gargantar (ASB)
    eggTempMin, // wikily.gg
    eggTempMax, // wikily.gg
  };
}

const BREEDING = {
  Vitryon: eggBreeding(70, 80),
  Khoron: eggBreeding(50, 60),
  Nanuqo: eggBreeding(0, 5),
  Pyraxus: eggBreeding(120, 130),
  Qilin: eggBreeding(24, 28),
  Silvanor: eggBreeding(30, 36),
  Xeranox: eggBreeding(10, 14),
  Zuffin: eggBreeding(36, 40, 90090), // 1 d 1 h 1 min 30 s
};

/**
 * Vitryon (Dragontopia, 10/12/2026). Measured on three creatures tamed in the wild by Dylan on Way of
 * Survivors (official stat multipliers), exported on 20/12/2026 (`test-data/vitryon/`), with the
 * levels read with the Tek binoculars (health, stamina, oxygen, food, weight, melee):
 *  - F Vitryon 1, level 264: wild 44 33 37 37 32 26, 54 domestic levels in melee;
 *  - F Vitryon 2, level 225: wild 32 44 40 28 48 32, none domestic;
 *  - M Vitryon 1, level 202: wild 45 29 28 32 40 27, none domestic.
 * No imprinting, no mutation. Then checked against the wiki (ark.wiki.gg/wiki/Vitryon, read on
 * 20/12/2026, D-50): every measured number is the wiki's, except the domestic melee gain (below), and
 * the wiki gives the ones the exports could not tell.
 */
const VITRYON: RawSpecies = {
  // measured (the exports' DinoClass, without "_C"); the same path on the wiki
  blueprintPath: "/Game/Dragontopia/Dragons/Classic/Crystal/ClassicDragon_Crystal_Character_BP.ClassicDragon_Crystal_Character_BP",
  name: "Vitryon",
  fullStatsRaw: [
    // Health. Base 950 and +15 % per wild level (142.5): measured, a straight line through the 3
    // exports (950.07 + 142.5 × wild), and wiki. Ta 0.5 (× 0.14 official = the 0.07 left over):
    // measured, and wiki. Tm 0: measured (no effectiveness in the value), wiki has none. Dom 0.108:
    // wiki, not measured (no domestic level in health).
    [950, 0.15, 0.108, 0.5, 0],
    // Stamina. Base 775, +6 % per wild level (46.5): measured on the 3 exports, and wiki. Ta, Tm 0:
    // measured, wiki has none. Dom 0.05: wiki, not measured.
    [775, 0.06, 0.05, 0, 0],
    // Torpidity. Base 750, +6 % per wild level (45), Ta 0.5: measured (750.5 + 45 × total wild level
    // on the 3 exports), and wiki. Never levelled.
    [750, 0.06, 0, 0.5, 0],
    // Oxygen. Base 200, +10 % per wild level (20): measured, and wiki. Dom 0.1: wiki, not measured.
    [200, 0.1, 0.1, 0, 0],
    // Food. Base 1650, +10 % per wild level (165): measured, and wiki. No taming bonus at all (the
    // values are round, no +0.15 as on the species of D-40): measured, wiki has none. Dom 0.1: wiki,
    // not measured.
    [1650, 0.1, 0.1, 0, 0],
    null, // water
    null, // temperature
    // Weight. Base 450, +2 % per wild level (9): measured, and wiki. Dom 0.04: wiki, not measured.
    [450, 0.02, 0.04, 0, 0],
    // Melee. Base 100 % (every species). +5 % per wild level: wiki. With it, F Vitryon 2 and M Vitryon 1
    // (no domestic level) give Tm × TE = 0.4 and Ta = −0.25 on both, the wiki's values, so TE = 1
    // (100 %) for both; Tm and TE are only measured as their product.
    // Dom 0.12: measured on F Vitryon 1 (54 levels). The wiki says 0.1, but with 0.1 the 26 wild and
    // 54 domestic levels read with the binoculars give at most 4.624 (melee 362.4 %) at 100 %
    // effectiveness, while the export has 5.0665 (406.7 %); 0.12 gives it exactly at 100 %. An
    // effectiveness above 100 % does not exist, so the wiki is wrong here: the reading wins (D-50).
    [1, 0.05, 0.12, -0.25, 0.4],
    // Speed: not levelled, 100 % in the 3 exports, wild 0 on the wiki. Dom 0.01: wiki, not measured.
    [1, 0, 0.01, 0, 0],
    null, // fortitude
    null, // crafting
  ],
  breeding: BREEDING.Vitryon,
  ...DRAGONTOPIA_COMMON,
};

/**
 * The other seven creatures of Dragontopia that ASB does not have (D-50): every number of
 * `fullStatsRaw` is the wiki's (ark.wiki.gg/wiki/<name>, read on 20/12/2026), read as explained at the
 * top of this file; nothing is measured. Blueprint: the `blueprintpath` of the wiki's infobox, without
 * "_C" (the class id is the one of the taming steps, taming-methods.ts).
 *
 * Beware: the wiki's domestic melee gain was wrong for the Vitryon (0.1 instead of the 0.12 measured).
 * All seven have 0.1 on the wiki too: kept, as D-50 says, until exports say otherwise. The wiki's
 * table of Lumina also differs from ASB (health +20 % / +13 % and no Ta on the wiki, +15 % / +10.8 % /
 * Ta 0.5 in ASB; the measured Vitryon follows ASB's pattern): the first export of each of the seven
 * should be checked as the Vitryon's were.
 */
function fromWiki(name: keyof typeof BREEDING, blueprintPath: string, stats: RawSpecies["fullStatsRaw"]): RawSpecies {
  return { blueprintPath, name, fullStatsRaw: stats, breeding: BREEDING[name], ...DRAGONTOPIA_COMMON };
}

// Columns: [base, wild, dom, Ta, Tm]. Row order: health, stamina, torpidity, oxygen, food, water,
// temperature, weight, melee, speed, fortitude, crafting.

/** ark.wiki.gg/wiki/Khoron, read on 20/12/2026. */
const KHORON = fromWiki("Khoron", "/Game/Dragontopia/Dragons/Hydra/DracoHydra_Character_BP.DracoHydra_Character_BP", [
  [1295, 0.15, 0.162, 0.5, 0], // health: wiki
  [800, 0.05, 0.05, 0, 0], // stamina: wiki
  [750, 0.06, 0, 0.5, 0], // torpidity: wiki
  [150, 0.1, 0.1, 0, 0], // oxygen: wiki
  [1800, 0.1, 0.1, 0, 0], // food: wiki (no taming bonus)
  null,
  null,
  [400, 0.02, 0.04, 0, 0], // weight: wiki
  [1, 0.05, 0.1, -0.25, 0.4], // melee: base 1 (every species), the rest wiki (damage1 = 60)
  [1, 0, 0.01, 0, 0], // speed: base 1 (every species), the rest wiki
  null,
  null,
]);

/** ark.wiki.gg/wiki/Nanuqo, read on 20/12/2026. */
const NANUQO = fromWiki("Nanuqo", "/Game/Dragontopia/Dragons/Classic/Ice/ClassicDragon_Ice_Character_BP.ClassicDragon_Ice_Character_BP", [
  [915, 0.15, 0.108, 0.5, 0], // health: wiki
  [750, 0.06, 0.05, 0, 0], // stamina: wiki
  [775, 0.06, 0, 0.5, 0], // torpidity: wiki
  [150, 0.1, 0.1, 0, 0], // oxygen: wiki
  [1650, 0.1, 0.1, 0, 0], // food: wiki (no taming bonus)
  null,
  null,
  [575, 0.02, 0.04, 0, 0], // weight: wiki
  [1, 0.05, 0.1, -0.25, 0.4], // melee: base 1 (every species), the rest wiki (damage1 = 48)
  [1, 0, 0.01, 0, 0], // speed: base 1 (every species), the rest wiki
  null,
  null,
]);

/** ark.wiki.gg/wiki/Pyraxus, read on 20/12/2026. */
const PYRAXUS = fromWiki("Pyraxus", "/Game/Dragontopia/Dragons/Classic/Fire/ClassicDragon_Fire_Character_BP.ClassicDragon_Fire_Character_BP", [
  [875, 0.15, 0.108, 0.5, 0], // health: wiki
  [775, 0.06, 0.05, 0, 0], // stamina: wiki
  [750, 0.06, 0, 0.5, 0], // torpidity: wiki
  [225, 0.1, 0.1, 0, 0], // oxygen: wiki
  [1650, 0.1, 0.1, 0, 0], // food: wiki (no taming bonus)
  null,
  null,
  [515, 0.02, 0.04, 0, 0], // weight: wiki
  [1, 0.05, 0.1, -0.25, 0.4], // melee: base 1 (every species), the rest wiki (damage1 = 48)
  [1, 0, 0.01, 0, 0], // speed: base 1 (every species), the rest wiki
  null,
  null,
]);

/** ark.wiki.gg/wiki/Qilin, read on 20/12/2026 (the only path of the eight the wiki gives without "_C"). */
const QILIN = fromWiki("Qilin", "/Game/Dragontopia/Dragons/Qilin/Qilin_Character_BP.Qilin_Character_BP", [
  [700, 0.15, 0.162, 0.5, 0], // health: wiki
  [560, 0.025, 0.025, 0, 0], // stamina: wiki
  [750, 0.06, 0, 0.5, 0], // torpidity: wiki
  [150, 0.1, 0.1, 0, 0], // oxygen: wiki
  [1800, 0.1, 0.1, 0, 0], // food: wiki (no taming bonus)
  null,
  null,
  [400, 0.02, 0.04, 0, 0], // weight: wiki
  [1, 0.05, 0.1, -0.25, 0.4], // melee: base 1 (every species), the rest wiki (damage1 = 35)
  [1, 0, 0.01, 0, 0], // speed: base 1 (every species), the rest wiki
  null,
  null,
]);

/** ark.wiki.gg/wiki/Silvanor, read on 20/12/2026. */
const SILVANOR = fromWiki("Silvanor", "/Game/Dragontopia/Dragons/Classic/Grass/ClassicDragon_Grass_Character_BP.ClassicDragon_Grass_Character_BP", [
  [905, 0.15, 0.108, 0.5, 0], // health: wiki
  [750, 0.06, 0.05, 0, 0], // stamina: wiki
  [775, 0.06, 0, 0.5, 0], // torpidity: wiki
  [185, 0.1, 0.1, 0, 0], // oxygen: wiki
  [1600, 0.1, 0.1, 0, 0], // food: wiki (no taming bonus)
  null,
  null,
  [575, 0.02, 0.04, 0, 0], // weight: wiki
  [1, 0.05, 0.1, -0.25, 0.4], // melee: base 1 (every species), the rest wiki (damage1 = 48)
  [1, 0, 0.01, 0, 0], // speed: base 1 (every species), the rest wiki
  null,
  null,
]);

/** ark.wiki.gg/wiki/Xeranox, read on 20/12/2026. */
const XERANOX = fromWiki("Xeranox", "/Game/Dragontopia/Dragons/XWing/XWing_Character_BP.XWing_Character_BP", [
  [1295, 0.15, 0.162, 0.5, 0], // health: wiki
  [795, 0.05, 0.05, 0, 0], // stamina: wiki
  [750, 0.06, 0, 0.5, 0], // torpidity: wiki
  [175, 0.1, 0.1, 0, 0], // oxygen: wiki
  [2100, 0.1, 0.1, 0, 0], // food: wiki (no taming bonus)
  null,
  null,
  [550, 0.02, 0.04, 0, 0], // weight: wiki
  [1, 0.05, 0.1, -0.25, 0.4], // melee: base 1 (every species), the rest wiki (damage1 = 60)
  [1, 0, 0.01, 0, 0], // speed: base 1 (every species), the rest wiki
  null,
  null,
]);

/**
 * ark.wiki.gg/wiki/Zuffin, read on 20/12/2026. A small shoulder dragon, not ridden (`rideable = No`),
 * but it breeds (`breedable = Yes`, Zuffin Egg). The shared hypotheses (displayed stats, imprinting)
 * come from ridden dragons: they are even less sure for it.
 */
const ZUFFIN = fromWiki("Zuffin", "/Game/Dragontopia/Dragons/Porcupine/DracoPorcupine_Character_BP.DracoPorcupine_Character_BP", [
  [200, 0.2, 0.27, 0.66, 0], // health: wiki
  [260, 0.1, 0.1, 0, 0], // stamina: wiki
  [450, 0.06, 0, 0.5, 0], // torpidity: wiki
  [150, 0.1, 0.1, 0, 0], // oxygen: wiki
  // food: wiki; its `foodTamingBonusMult = 0.15` written as the flat +0.15 of patch 97 (D-40), not measured
  [1200, 0.1, 0.1, 0.15, 0],
  null,
  null,
  [200, 0.02, 0.04, 0, 0], // weight: wiki
  [1, 0.05, 0.1, 0.4, 0.35], // melee: base 1 (every species), the rest wiki (damage1 = 10)
  [1, 0, 0.01, 0, 0], // speed: base 1 (every species), the rest wiki
  null,
  null,
]);

/** Our values, in the format of the ASB data. */
export const OWN_SPECIES: readonly RawSpecies[] = [VITRYON, KHORON, NANUQO, PYRAXUS, QILIN, SILVANOR, XERANOX, ZUFFIN];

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
