import { describe, expect, it } from "vitest";
import { offscreenSide } from "./gantt";

describe("offscreenSide", () => {
  const width = 1680;

  it("points to a bar past either edge", () => {
    const shown = { left: 400, right: 1000 };
    expect(offscreenSide({ left: 1100, right: 1200 }, shown, width)).toBe("right");
    expect(offscreenSide({ left: 100, right: 300 }, shown, width)).toBe("left");
    expect(offscreenSide({ left: 300, right: 500 }, shown, width)).toBeUndefined();
  });

  it("counts a sliver at the edge as out while the scale scrolls that way", () => {
    const shown = { left: 400, right: 1000 };
    expect(offscreenSide({ left: 990, right: 1200 }, shown, width)).toBe("right");
    expect(offscreenSide({ left: 100, right: 410 }, shown, width)).toBe("left");
  });

  it("leaves short bars at the ends of the scale alone once they are in view", () => {
    const first = { left: 0, right: 15 };
    const last = { left: 1668, right: 1680 };
    const all = { left: 0, right: width };
    expect(offscreenSide(first, all, width)).toBeUndefined();
    expect(offscreenSide(last, all, width)).toBeUndefined();
    expect(offscreenSide(last, { left: 1080, right: width }, width)).toBeUndefined();
  });
});
