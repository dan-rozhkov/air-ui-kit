import { describe, expect, it } from "vitest";
import { routines } from "@/catalog/routines";
import { steps } from "@/catalog/schedule";
import { displayText } from "./display-text.gen";

// Screens show these as titles. When one is missing, run npm run display-text.
describe("display text", () => {
  it("has dots for every routine name and timeline step", () => {
    const titles = [...routines.map((r) => r.name), ...steps.map((s) => s.title)];
    expect(titles.filter((title) => !(title in displayText))).toEqual([]);
  });
});
