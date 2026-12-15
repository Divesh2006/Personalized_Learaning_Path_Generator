import { describe, expect, it } from "vitest";
import { getSceneThemePalette } from "../scene/themePalette.ts";

describe("scene themePalette", () => {
  it("keeps Studio Light and OpenCode palettes strictly isolated", () => {
    const studio = getSceneThemePalette("studio");
    const opencode = getSceneThemePalette("opencode");

    expect(studio.canvasBg).toBe("#F4F4F5");
    expect(studio.availableRing).toBe("#2563EB");
    expect(studio.completedBody).toBe("#059669");
    expect(studio.remedialAccent).toBe("#D97706");

    expect(opencode.canvasBg).toBe("#201d1d");
    expect(opencode.availableBody).toBe("#302c2c");
    expect(opencode.availableRing).toBe("#007aff");
    expect(opencode.completedBody).toBe("#30d158");
    expect(opencode.remedialAccent).toBe("#ff9f0a");
  });
});
