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
      canvasBg: "#0e1015",
      gridCell: "#191d26",
      gridSection: "#272d3b",
      vignetteColor: "rgba(6, 8, 12, 0.42)",
      lockedBody: "#272c38",
      lockedCap: "#323847",
      lockedRing: "#464f63",
      lockedLine: "#707789",
      availableBody: "#1a1e28",
      availableCap: "#232836",
      availableRing: "#5b8def",
      availableDot: "#5b8def",
      completedBody: "#3a986c",
      completedCap: "#4bb583",
      completedRing: "#2d7a56",
      remedialAccent: "#d49a45",
      selectedAccent: "#74a0f4",
      edgeLocked: "#464f63",
      edgeAvailable: "#5b8def",
      edgeCompleted: "#4bb583",
      edgeRemedial: "#d49a45",
      ringOffset: "#0e1015",
    };
  }

  return {
    canvasBg: "#f6f5f2",
    gridCell: "#e8e6e0",
    gridSection: "#d8d5cd",
    vignetteColor: "rgba(24, 26, 32, 0.14)",
    lockedBody: "#dcd9d2",
    lockedCap: "#eae8e2",
    lockedRing: "#a9a59c",
    lockedLine: "#8d8a82",
    availableBody: "#1f232c",
    availableCap: "#2d323e",
    availableRing: "#3b6fd8",
    availableDot: "#3b6fd8",
    completedBody: "#2e8b62",
    completedCap: "#3aa173",
    completedRing: "#236e4d",
    remedialAccent: "#b87b28",
    selectedAccent: "#3b6fd8",
    edgeLocked: "#b5b1a8",
    edgeAvailable: "#3b6fd8",
    edgeCompleted: "#2e8b62",
    edgeRemedial: "#b87b28",
    ringOffset: "#f6f5f2",
  };
}
