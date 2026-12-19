// ENF-02: the request bodies the API accepts are bounded (docs/AUDIT-SECURITE.md).
import { describe, expect, it } from "vitest";
import { deleteTribeSchema, joinTribeSchema, saveCreaturesSchema, updateCreatureSchema } from "./creature";

describe("bornes des requêtes", () => {
  it("EF-26 la confirmation de suppression d'une tribu est bornée", () => {
    expect(deleteTribeSchema.safeParse({ confirmName: "Les Rexeurs" }).success).toBe(true);
    expect(deleteTribeSchema.safeParse({ confirmName: "x".repeat(201) }).success).toBe(false);
  });
  it("EF-04 un code d'invitation trop long est refusé", () => {
    expect(joinTribeSchema.safeParse({ code: "x".repeat(65) }).success).toBe(false);
  });
  it("les champs inconnus sont retirés (pas de tribeId ni de createdBy imposé par le client)", () => {
    const parsed = updateCreatureSchema.parse({ name: "Rex", tribeId: "autre", createdBy: "autre" });
    expect(parsed).toEqual({ name: "Rex" });
  });
  it("une sauvegarde vide est refusée", () => {
    expect(saveCreaturesSchema.safeParse({ creatures: [] }).success).toBe(false);
  });
});
