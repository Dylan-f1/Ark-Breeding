// Which species of the ASB data a player can own, and how they are named: shared by the library
// (D-21, D-23) and the public species pages (EF-18), built at compile time.

import { speciesIdFromBlueprint } from "./creature";
import type { RawSpecies } from "./species";

/**
 * ASB tags a creature with the map or DLC it comes from as if it were a variant ("ScorchedEarth"
 * for the wyverns): with only such tags, it is a species of its own, not a variant. Only the maps
 * already out on ASA (14/10/2026): Genesis 2, Crystal Isles, Fjordur, Lost Island are not (D-23).
 * "Ocean" goes with Genesis (X- creatures). The premium creatures (Fantastic Tames…) carry pack
 * tags: "Companion" (Drakelings, Veilwyn), "Steampunk" (Cosmo), "Wasteland" (Armadoggo).
 */
const MAP_TAGS = new Set([
  "Aberration", "Astraeos", "Extinction", "Genesis", "LostColony", "Ocean", "Ragnarok", "ScorchedEarth", "Valguero",
  "Companion", "Steampunk", "Wasteland",
]);

/**
 * Left out of the catalog: creatures a player cannot tame (event decorations, bosses, alphas, taming
 * stages) and the Tek Giganotosaurus, which is a plain Giganotosaurus in game (D-23).
 */
const NOT_OWNABLE = new Set([
  "AstralMammoth_Character_BP", // Astraeos alphas: neither tameable nor bred (D-39)
  "AstralRockDrake_Character_BP",
  "BionicGigant_Character_BP", // Tek Giganotosaurus
  "BossBat_Character_BP", // Gigadesmodus (boss)
  "BunnyOviraptor_Character_BP",
  "ChupaCabra_Character_BP", // Nameless
  "ChupaCabra_Character_BP_Surface",
  "Direbear_Character_Polar", // Polar Bear
  "Dodo_Character_BP_Birthday", // Party Dodo
  "Dodo_Character_BP_Bunny",
  "LighBacon_Character_BP_LuminaTaming", // Argentavis being turned into a Lumina
  "Maelizard_Character_BP", // Maeguana
  "Purlovia_Character_BP_Polar",
  "SpiderS_Character_BP_Juvenile", // Araneo, young
  "Yeti_Character_BP",
]);

/**
 * Creatures that only breed once the player has the "Dragon Mating" skill: every Dragontopia dragon,
 * by catalog id. Confirmed by Dylan on 28/12/2026. The Drathorak, a boss, is not one of them.
 */
export const DRAGON_MATING_SPECIES: ReadonlySet<string> = new Set([
  "Umbra_Character_BP",
  "Lumina_Character_BP",
  "Gargantar_Character_BP",
  "DracoHydra_Character_BP", // Khoron
  "ClassicDragon_Ice_Character_BP", // Nanuqo
  "ClassicDragon_Fire_Character_BP", // Pyraxus
  "Qilin_Character_BP",
  "ClassicDragon_Grass_Character_BP", // Silvanor
  "ClassicDragon_Crystal_Character_BP", // Vitryon
  "XWing_Character_BP", // Xeranox
  "DracoPorcupine_Character_BP", // Zuffin
]);

/** A species of its own (not a mission, boss or aberrant variant). */
export const isOwnSpecies = (raw: RawSpecies) => (raw.variants ?? []).every((v) => MAP_TAGS.has(v));

/** "Dodo (Bog, Gauntlet…)" for variants; map and pack tags are left out. */
export function speciesLabel(raw: RawSpecies): string {
  const extra = raw.variants?.filter((v) => !raw.name.includes(v) && !MAP_TAGS.has(v)) ?? [];
  return extra.length ? `${raw.name} (${extra.join(", ")})` : raw.name;
}

/** Address of the public page: "Tidepup (Large)" → "tidepup-large". */
export function speciesSlug(label: string): string {
  return label
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export interface CatalogEntry {
  id: string;
  label: string;
  slug: string;
  raw: RawSpecies;
}

/** Species a player can own, one per name, sorted by name (D-21, D-23). */
export function buildCatalog(all: readonly RawSpecies[]): CatalogEntry[] {
  const byName = new Map<string, RawSpecies>();
  for (const raw of all) {
    // D-49: a species of ours breeds even when its breeding times are not known yet
    const breeds = !!raw.breeding || !!raw.breedingTimesUnknown;
    if (!isOwnSpecies(raw) || !breeds || NOT_OWNABLE.has(speciesIdFromBlueprint(raw.blueprintPath))) continue;
    const label = speciesLabel(raw);
    const kept = byName.get(label);
    // the base blueprint has the shortest path (not _Juvenile, _Override…)
    if (!kept || raw.blueprintPath.length < kept.blueprintPath.length) byName.set(label, raw);
  }
  return [...byName.entries()]
    .map(([label, raw]) => ({ id: speciesIdFromBlueprint(raw.blueprintPath), label, slug: speciesSlug(label), raw }))
    .sort((a, b) => a.label.localeCompare(b.label, "fr"));
}

/**
 * A picture hosted with the site (`apps/web/public/creatures/<file>`), shown as it is, with its size
 * so the page does not jump while it loads. Only the creatures with no coloured render have one (D-48).
 */
export interface SpeciesPicture {
  file: string;
  width: number;
  height: number;
}

/** What `buildPublicCatalog` needs of a taming method: see `TamingMethod` (taming.ts). */
export interface PublicSpeciesSource {
  id: string;
  /** English name, as in the game. */
  name: string;
  /** `breedingUnknown`: nobody knows yet whether it breeds (a boss), so no breeding is promised. */
  notInAsb?: { dlc: string; released: string; breedingUnknown?: boolean };
  image?: SpeciesPicture;
}

/**
 * A species of the public pages (EF-18). `data` is the catalog entry; it is null for a creature out
 * in the game that ASB has no values for yet (D-46): the page then has a name, its taming link and
 * no stat, no breeding time.
 */
export interface PublicSpeciesEntry {
  id: string;
  label: string;
  slug: string;
  /** Name in the game, which keys the drawing. */
  name: string;
  data: CatalogEntry | null;
  /** Set exactly when `data` is null: the DLC the creature comes with and its release day. */
  pending: { dlc: string; released: string; breedingUnknown?: boolean } | null;
  /**
   * Picture of a creature with no coloured render (D-48): those with no data, and those whose values
   * are ours (D-47, Vitryon) and that keep their dossier drawing; null for the others.
   */
  image: SpeciesPicture | null;
}

/**
 * The species of the public pages: the catalog plus the creatures of `methods` that ASB does not
 * have yet (D-46), one list sorted by name. A creature ASB publishes later (same id, or same name)
 * is a catalog entry like any other: it is never listed twice. Only the public pages use this list;
 * the library, the extractor, the timers and the breeding plan keep `buildCatalog`.
 */
export function buildPublicCatalog(all: readonly RawSpecies[], methods: readonly PublicSpeciesSource[]): PublicSpeciesEntry[] {
  const catalog = buildCatalog(all);
  const known = new Set(catalog.flatMap((e) => [e.id, e.slug]));
  const images = new Map(methods.flatMap((m) => (m.image ? [[m.id, m.image] as const] : [])));
  const entries: PublicSpeciesEntry[] = catalog.map((e) => ({
    id: e.id,
    label: e.label,
    slug: e.slug,
    name: e.raw.name,
    data: e,
    pending: null,
    image: images.get(e.id) ?? null,
  }));
  for (const m of methods) {
    if (!m.notInAsb) continue;
    const slug = speciesSlug(m.name);
    if (known.has(m.id) || known.has(slug)) continue;
    known.add(m.id);
    known.add(slug);
    entries.push({ id: m.id, label: m.name, slug, name: m.name, data: null, pending: m.notInAsb, image: m.image ?? null });
  }
  return entries.sort((a, b) => a.label.localeCompare(b.label, "fr"));
}
