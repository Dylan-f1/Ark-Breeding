import { TAMING_METHODS } from "@ark-breeding/core/taming-methods";
import { describe, expect, it } from "vitest";
import { foodLabel } from "./food-names";

describe("foodLabel", () => {
  // foodLabel falls back to the English name without a word: every item of the taming steps must
  // have its French one
  it("translates every item the taming steps say to give", () => {
    const names = [...new Set(TAMING_METHODS.flatMap((m) => m.items ?? []))];
    expect(names.length).toBeGreaterThan(0);
    expect(names.filter((n) => foodLabel(n) === n)).toEqual([]);
  });
});
