import { describe, expect, it } from "vitest";
import { fromUnit, toUnit } from "./LengthUnit";

describe("length units", () => {
  it("converts both ways", () => {
    expect(toUnit(25.4, "in")).toBe(1);
    expect(fromUnit(2, "in")).toBe(50.8);
    expect(toUnit(12, "mm")).toBe(12);
  });
});
