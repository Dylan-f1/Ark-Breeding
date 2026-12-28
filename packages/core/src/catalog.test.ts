import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DRAGON_MATING_SPECIES, buildCatalog, buildPublicCatalog, speciesSlug } from "./catalog";
import { ASA_SPECIES } from "./species-data";
import { TAMING_METHODS } from "./taming-methods";

// D-46: the public pages list the creatures ASB does not have yet; nothing else does. The 8 creatures
// of Dragontopia ASB lacks left this list for the catalog with our own values (D-47: Vitryon; D-50:
// the 7 others, own-species.test.ts); today it only holds the Drathorak, a boss with no value at all.
const DRAGONTOPIA_OURS = ["Khoron", "Nanuqo", "Pyraxus", "Qilin", "Silvanor", "Vitryon", "Xeranox", "Zuffin"];
const PENDING = { id: "Prochaine_Character_BP", name: "Prochaine", notInAsb: { dlc: "Test", released: "2026-12-10" } };

describe("buildPublicCatalog (D-46)", () => {
  const catalog = buildCatalog(ASA_SPECIES);
  const publicList = buildPublicCatalog(ASA_SPECIES, TAMING_METHODS);
  const pending = publicList.filter((e) => e.pending);

  it("n'a qu'une créature sans données, le Drathorak : les 8 de Dragontopia sont au catalogue (D-50)", () => {
    expect(pending.map((e) => e.label)).toEqual(["Drathorak"]);
    expect(pending[0]!.pending?.breedingUnknown).toBe(true);
    expect(publicList).toHaveLength(catalog.length + 1);
    for (const name of DRAGONTOPIA_OURS) expect(catalog.filter((e) => e.label === name || e.slug === speciesSlug(name))).toHaveLength(1);
    // the others come as they are, in the order of the catalog
    expect(publicList.filter((e) => e.data).map((e) => e.data)).toEqual(catalog);
    expect(catalog.filter((e) => e.label === "Drathorak")).toEqual([]);
  });

  it("demande la compétence « Dragon Mating » aux 11 dragons de Dragontopia, et à eux seuls", () => {
    const labels = publicList.filter((e) => DRAGON_MATING_SPECIES.has(e.id)).map((e) => e.label);
    expect(labels).toEqual(["Gargantar", "Khoron", "Lumina", "Nanuqo", "Pyraxus", "Qilin", "Silvanor", "Umbra", "Vitryon", "Xeranox", "Zuffin"]);
    expect(DRAGON_MATING_SPECIES.size).toBe(11);
  });

  it("ajoute une créature sans données au catalogue, marquée avec son extension, sans toucher à celui-ci", () => {
    const list = buildPublicCatalog(ASA_SPECIES, [PENDING]);
    expect(list).toHaveLength(catalog.length + 1);
    const e = list.find((x) => x.pending)!;
    expect(e.data).toBeNull();
    expect(e.pending).toEqual({ dlc: "Test", released: "2026-12-10" });
    expect(e.slug).toBe(speciesSlug(e.label));
    expect(e.name).toBe(e.label);
    for (const x of list.filter((x) => !x.pending)) expect(x.data?.id).toBe(x.id);
    expect(list.filter((x) => x.data).map((x) => x.data)).toEqual(catalog);
  });

  it("donne à chaque créature de Dragontopia son image, présente dans public/creatures avec ses dimensions (D-48)", () => {
    for (const e of publicList.filter((e) => e.image)) {
      expect(e.image).toEqual({ file: `${e.name}_ASA.webp`, width: expect.any(Number), height: expect.any(Number) });
      const file = new URL(`../../../apps/web/public/creatures/${e.image!.file}`, import.meta.url);
      expect(existsSync(file), e.image!.file).toBe(true);
      // WebP lossy (VP8): width and height are 14 bits at bytes 26 and 28
      const bytes = readFileSync(file);
      expect(bytes.toString("ascii", 12, 16)).toBe("VP8 ");
      expect([bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff]).toEqual([e.image!.width, e.image!.height]);
    }
    // the others keep their coloured render: no picture field, except our own species with no
    // render, which keep their dossier picture (D-47, D-50)
    const withPicture = publicList.filter((e) => e.image).map((e) => e.label);
    expect(withPicture).toEqual(DRAGONTOPIA_OURS);
  });

  it("garde au catalogue une espèce qui se reproduit sans temps d'élevage connus (D-49)", () => {
    const raw = { blueprintPath: "/Game/Test/Prochaine_Character_BP.Prochaine_Character_BP", name: "Prochaine", fullStatsRaw: [], skipWildLevelStats: 0 };
    expect(buildCatalog([raw])).toEqual([]);
    expect(buildCatalog([{ ...raw, breedingTimesUnknown: true }]).map((e) => e.label)).toEqual(["Prochaine"]);
  });

  it("une créature sans image reste gérée : image nulle", () => {
    const list = buildPublicCatalog(ASA_SPECIES, [{ id: "Sans_Character_BP", name: "Sans", notInAsb: { dlc: "Test", released: "2026-12-10" } }]);
    expect(list.find((e) => e.label === "Sans")?.image).toBeNull();
  });

  it("n'a ni doublon d'adresse ni d'identifiant, et reste trié par nom", () => {
    expect(new Set(publicList.map((e) => e.slug)).size).toBe(publicList.length);
    expect(new Set(publicList.map((e) => e.id)).size).toBe(publicList.length);
    const labels = publicList.map((e) => e.label);
    expect(labels).toEqual([...labels].sort((a, b) => a.localeCompare(b, "fr")));
  });

  it("range une créature sans données parmi les autres, par ordre alphabétique", () => {
    const list = buildPublicCatalog(ASA_SPECIES, [PENDING]);
    const i = list.findIndex((e) => e.label === "Prochaine");
    expect(list[i - 1]!.label.localeCompare("Prochaine", "fr")).toBeLessThan(0);
    expect(list[i + 1]!.label.localeCompare("Prochaine", "fr")).toBeGreaterThan(0);
  });

  it("ignore les méthodes d'une espèce que le catalogue a déjà (Umbra, Wyvern…)", () => {
    expect(TAMING_METHODS.some((m) => !m.notInAsb)).toBe(true);
    expect(publicList.filter((e) => e.label === "Umbra")).toHaveLength(1);
    expect(publicList.find((e) => e.label === "Umbra")?.data).not.toBeNull();
  });

  it("une espèce qu'ASB publie plus tard devient une fiche normale, sans doublon", () => {
    const rex = catalog.find((e) => e.label === "Rex")!;
    // same id: the creature was added to ASB under the id the taming method uses
    const sameId = [{ id: rex.id, name: "Rex bis", notInAsb: { dlc: "Test", released: "2026-12-10" } }];
    const byId = buildPublicCatalog(ASA_SPECIES, sameId);
    expect(byId).toHaveLength(catalog.length);
    expect(byId.find((e) => e.slug === rex.slug)?.data).toEqual(rex);
    // same name, another id
    const sameName = [{ id: "Autre_Character_BP", name: "Rex", notInAsb: { dlc: "Test", released: "2026-12-10" } }];
    const byName = buildPublicCatalog(ASA_SPECIES, sameName);
    expect(byName).toHaveLength(catalog.length);
    expect(byName.every((e) => e.pending === null)).toBe(true);
  });

  it("ne garde que les méthodes marquées « pas encore dans ASB »", () => {
    const list = buildPublicCatalog(ASA_SPECIES, [{ id: "Inconnue_Character_BP", name: "Inconnue" }]);
    expect(list).toHaveLength(catalog.length);
  });
});
