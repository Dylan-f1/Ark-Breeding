import { describe, expect, it } from "vitest";
import { buildCatalog } from "./catalog";
import { ASA_SPECIES } from "./species-data";
import { bodyParts, tamedAwake, tamingSupport, type TamingSpecies } from "./taming";
import { findKnockoutMethod, findTamingMethod, findTamingSpecies } from "./taming-data";

const catalog = buildCatalog(ASA_SPECIES);
const species = (name: string) => {
  const entry = catalog.find((e) => e.label === name);
  const taming = entry && findTamingSpecies(entry.raw.blueprintPath);
  if (!taming) throw new Error(`no taming data for ${name}`);
  return taming;
};
const weak = (name: string) => bodyParts(species(name)).weakPoint;
const guarded = (name: string) => bodyParts(species(name)).protectedParts.map((p) => [p.target, p.multiplier]);

// ASB replaces the ASE body parts by the ASA ones as a whole (Species.LoadOverrides). Our build
// script once left them out, which kept the ASE values, or none.
describe("body parts of the ASA data (build:species)", () => {
  const bones = (name: string) => Object.entries(species(name).boneDamageAdjusters ?? {});
  const value = (name: string, bone: RegExp) => [...new Set(bones(name).filter(([b]) => bone.test(b)).map(([, v]) => v))];

  it("has the ASA values, not the ASE ones nor nothing", () => {
    expect(value("Rex", /head|jaw/i)).toEqual([1.5]);
    expect(value("Bison", /head|jaw|muzzle|snout/i)).toContain(1.5);
    expect(Math.max(...bones("Argentavis").map(([, v]) => v))).toBe(3);
    expect(Math.max(...bones("Carnotaurus").map(([, v]) => v))).toBe(1.5);
    expect(Math.max(...bones("Allosaurus").map(([, v]) => v))).toBe(1.5);
    expect(value("Triceratops", /head|jaw/i)).toEqual([0.15]);
    expect(value("Pulmonoscorpius", /tail/i)).toEqual([2]);
    expect(value("Stegosaurus", /head|jaw/i)).toEqual([1.67]);
  });
});

describe("weak point", () => {
  it("names the part with the highest multiplier", () => {
    expect(weak("Rex")).toEqual({ label: "Tête", multiplier: 1.5 });
    expect(weak("Bison")).toEqual({ label: "Tête", multiplier: 1.5 });
    expect(weak("Argentavis")?.multiplier).toBe(3);
    expect(weak("Stegosaurus")).toEqual({ label: "Tête", multiplier: 1.67 });
    expect(weak("Doedicurus")?.label).toBe("Cou");
    expect(weak("Anglerfish")).toEqual({ label: "Leurre", multiplier: 2 });
    expect(weak("Velonasaur")).toEqual({ label: "Queue", multiplier: 1.5 });
    expect(weak("Pulmonoscorpius")).toEqual({ label: "Queue", multiplier: 2 });
  });

  it("stays neutral for a bone it cannot name", () => {
    expect(weak("Lymantria")?.label).toBe("Point faible");
  });

  const made = (boneDamageAdjusters: Record<string, number>): TamingSpecies => ({ blueprintPath: "x", name: "X", boneDamageAdjusters });

  it("the head wins a tie, and a named part wins over an unknown bone", () => {
    expect(bodyParts(made({ c_neck1: 3, Cnt_Head_JNT: 3 })).weakPoint?.label).toBe("Tête");
    expect(bodyParts(made({ joint17: 2, c_tail: 2 })).weakPoint?.label).toBe("Queue");
    expect(bodyParts(made({ joint17: 3, c_head: 2 })).weakPoint?.label).toBe("Point faible");
  });

  it("is null without a multiplier above 1", () => {
    expect(bodyParts(made({ c_head: 1 }))).toEqual({ weakPoint: null, protectedParts: [] });
    expect(bodyParts({ blueprintPath: "x", name: "X" })).toEqual({ weakPoint: null, protectedParts: [] });
    const none = catalog.map((e) => findTamingSpecies(e.raw.blueprintPath)).find((s) => s && !s.boneDamageAdjusters)!;
    expect(bodyParts(none)).toEqual({ weakPoint: null, protectedParts: [] });
  });
});

describe("protected parts", () => {
  it("lists the head, the back and the trunk below ×1", () => {
    expect(guarded("Triceratops")).toContainEqual(["la tête", 0.15]);
    expect(guarded("Pachy")).toContainEqual(["la tête", 0.125]);
    expect(guarded("Pachyrhinosaurus")).toContainEqual(["la tête", 0.25]);
    expect(guarded("Stegosaurus")).toContainEqual(["le dos", 0.7]);
    expect(guarded("Morellatops")).toContainEqual(["le dos", 0.2]);
    expect(guarded("Carbonemys")).toContainEqual(["le tronc", 0.2]);
    expect(guarded("Rex")).toEqual([]);
  });

  it("protects the head only if all its bones do, and leaves the tail and the neck aside", () => {
    const made = (boneDamageAdjusters: Record<string, number>) => bodyParts({ blueprintPath: "x", name: "X", boneDamageAdjusters }).protectedParts;
    expect(made({ c_head: 0.5, c_jaw: 1.5 })).toEqual([]);
    expect(made({ c_head: 0.2, c_jaw: 0.4 })).toEqual([{ target: "la tête", pronoun: "elle", multiplier: 0.4 }]);
    expect(made({ c_tail: 0.2, c_neck: 0.2, joint17: 0.2 })).toEqual([]);
  });
});

// Every species the page shows weapons for. A new bone after an ASB update shows up here.
describe("guard: bones of the knocked-out species", () => {
  const knockedOut = catalog.flatMap((e) => {
    const s = findTamingSpecies(e.raw.blueprintPath);
    return s && !findTamingMethod(e.id) && !findKnockoutMethod(e.id) && tamingSupport(s) === "calculable" && !tamedAwake(s) ? [{ label: e.label, s }] : [];
  });

  it("only these fall back to the neutral « Point faible »", () => {
    expect(knockedOut.length).toBeGreaterThan(80);
    expect(knockedOut.filter(({ s }) => bodyParts(s).weakPoint?.label === "Point faible").map((e) => e.label)).toEqual(["Lymantria"]);
  });

  it("only these bones have no name", () => {
    const named = /head|jaw|muzzle|snout|eye|bait|gill|tail|neck|spine|body/i;
    const unnamed = knockedOut.flatMap(({ label, s }) =>
      Object.entries(s.boneDamageAdjusters ?? {})
        .filter(([bone]) => !named.test(bone))
        .map(([bone, multiplier]) => `${label}: ${bone} ×${multiplier}`),
    );
    expect(unnamed).toEqual(["Achatina: joint17 ×0.1", "Lymantria: l_tooth ×3", "Lymantria: r_tooth ×3", "Lymantria: c_stinger1 ×3"]);
  });
});
