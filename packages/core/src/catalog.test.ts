import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildCatalog, buildPublicCatalog, speciesSlug } from "./catalog";
import { ASA_SPECIES } from "./species-data";
import { TAMING_METHODS } from "./taming-methods";

// D-46: the public pages list the creatures ASB does not have yet; nothing else does. The Vitryon
// left this list for the catalog with our own values (D-47, own-species.test.ts).
const DRAGONTOPIA_NEW = ["Khoron", "Nanuqo", "Pyraxus", "Qilin", "Silvanor", "Xeranox", "Zuffin"];

describe("buildPublicCatalog (D-46)", () => {
  const catalog = buildCatalog(ASA_SPECIES);
  const publicList = buildPublicCatalog(ASA_SPECIES, TAMING_METHODS);
  const pending = publicList.filter((e) => e.pending);

  it("ajoute les 7 créatures de Dragontopia sans données au catalogue, sans toucher à celui-ci", () => {
    expect(pending.map((e) => e.label).sort()).toEqual(DRAGONTOPIA_NEW);
    expect(publicList).toHaveLength(catalog.length + DRAGONTOPIA_NEW.length);
    // the library keeps its own list: none of the 8 is in it
    for (const name of DRAGONTOPIA_NEW) expect(catalog.some((e) => e.label === name || e.slug === speciesSlug(name))).toBe(false);
    // the others come as they are, in the order of the catalog
    expect(publicList.filter((e) => e.data).map((e) => e.data)).toEqual(catalog);
  });

  it("marque ces créatures sans données, avec leur extension", () => {
    for (const e of pending) {
      expect(e.data).toBeNull();
      expect(e.pending).toEqual({ dlc: "Dragontopia", released: "2026-12-10" });
      expect(e.slug).toBe(speciesSlug(e.label));
      expect(e.name).toBe(e.label);
    }
    for (const e of publicList.filter((e) => !e.pending)) expect(e.data?.id).toBe(e.id);
  });

  it("donne à chacune son image, présente dans public/creatures avec ses dimensions (D-48)", () => {
    for (const e of pending) {
      expect(e.image).toEqual({ file: `${e.name}_ASA.webp`, width: expect.any(Number), height: expect.any(Number) });
      const file = new URL(`../../../apps/web/public/creatures/${e.image!.file}`, import.meta.url);
      expect(existsSync(file), e.image!.file).toBe(true);
      // WebP lossy (VP8): width and height are 14 bits at bytes 26 and 28
      const bytes = readFileSync(file);
      expect(bytes.toString("ascii", 12, 16)).toBe("VP8 ");
      expect([bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff]).toEqual([e.image!.width, e.image!.height]);
    }
    // the others keep their coloured render: no picture field, except our own species with no
    // render, which keep their dossier picture (D-47: Vitryon)
    const withPicture = publicList.filter((e) => !e.pending && e.image).map((e) => e.label);
    expect(withPicture).toEqual(["Vitryon"]);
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

  it("range les nouvelles créatures parmi les autres, par ordre alphabétique", () => {
    const i = publicList.findIndex((e) => e.label === "Khoron");
    expect(publicList[i - 1]!.label.localeCompare("Khoron", "fr")).toBeLessThan(0);
    expect(publicList[i + 1]!.label.localeCompare("Khoron", "fr")).toBeGreaterThan(0);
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
