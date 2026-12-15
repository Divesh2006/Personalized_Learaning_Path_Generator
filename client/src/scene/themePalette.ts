export type UiTheme = "studio" | "opencode";

export interface SceneThemePalette {
  canvasBg: string;
  gridCell: string;
  gridSection: string;
  vignetteColor: string;
  lockedBody: string;
  lockedCap: string;
  lockedRing: string;
  lockedLine: string;
  availableBody: string;
  availableCap: string;
  availableRing: string;
  availableDot: string;
  completedBody: string;
  completedCap: string;
  completedRing: string;
  remedialAccent: string;
  selectedAccent: string;
  edgeLocked: string;
  edgeAvailable: string;
  edgeCompleted: string;
  edgeRemedial: string;
  ringOffset: string;
}

export function getSceneThemePalette(theme: UiTheme): SceneThemePalette {
  if (theme === "opencode") {
    return {
      canvasBg: "#201d1d",
      gridCell: "#2e2a2a",
      gridSection: "#494545",
      vignetteColor: "rgba(15, 0, 0, 0.32)",
      lockedBody: "#4a4646",
      lockedCap: "#5a5555",
      lockedRing: "#646262",
      lockedLine: "#9a9898",
      availableBody: "#302c2c",
      availableCap: "#3e3939",
      availableRing: "#007aff",
      availableDot: "#007aff",
      completedBody: "#30d158",
      completedCap: "#46db6a",
      completedRing: "#249e42",
      remedialAccent: "#ff9f0a",
      selectedAccent: "#007aff",
      edgeLocked: "#646262",
      edgeAvailable: "#007aff",
      edgeCompleted: "#30d158",
      edgeRemedial: "#ff9f0a",
      ringOffset: "#201d1d",
    };
  }

  return {
    canvasBg: "#F4F4F5",
    gridCell: "#E4E4E7",
    gridSection: "#D4D4D8",
    vignetteColor: "rgba(24, 24, 27, 0.16)",
    lockedBody: "#D4D4D8",
    lockedCap: "#E4E4E7",
    lockedRing: "#A1A1AA",
    lockedLine: "#A1A1AA",
    availableBody: "#18181B",
    availableCap: "#27272A",
    availableRing: "#2563EB",
    availableDot: "#2563EB",
    completedBody: "#059669",
    completedCap: "#10B981",
    completedRing: "#047857",
    remedialAccent: "#D97706",
    selectedAccent: "#2563EB",
    edgeLocked: "#A1A1AA",
    edgeAvailable: "#2563EB",
    edgeCompleted: "#059669",
    edgeRemedial: "#D97706",
    ringOffset: "#F4F4F5",
  };
}
