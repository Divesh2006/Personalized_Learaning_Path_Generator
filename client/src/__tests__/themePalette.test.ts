import { describe, expect, it } from "vitest";
import { getSceneThemePalette } from "../scene/themePalette.ts";

describe("scene themePalette", () => {
  it("keeps Studio Light and Dark Ink Slate palettes strictly isolated", () => {
    const studio = getSceneThemePalette("studio");
    const opencode = getSceneThemePalette("opencode");

    expect(studio.canvasBg).toBe("#f6f5f2");
    expect(studio.availableRing).toBe("#3b6fd8");
    expect(studio.completedBody).toBe("#2e8b62");
    expect(studio.remedialAccent).toBe("#b87b28");

    expect(opencode.canvasBg).toBe("#0e1015");
    expect(opencode.availableBody).toBe("#1a1e28");
    expect(opencode.availableRing).toBe("#5b8def");
    expect(opencode.completedBody).toBe("#3a986c");
    expect(opencode.remedialAccent).toBe("#d49a45");
  });
});
