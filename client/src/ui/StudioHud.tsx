import { Box, List, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";
import { TopicIcon } from "../icons/index.ts";
import type { UiTheme } from "../scene/themePalette.ts";
import type { TourView } from "../store/pathStore.ts";
import type { DataSource, LearningPath } from "../types/learningPath.ts";
import { computePathProgress } from "../utils/dagState.ts";

export type WorkspaceViewMode = "3d" | "list";

export interface StudioHudProps {
  activePath: LearningPath;
  savedPaths: LearningPath[];
  dataSource?: DataSource;
  viewMode: WorkspaceViewMode;
  tourView: TourView;
  activeLayerIndex: number;
  maxLayerIndex: number;
  drawerOpen?: boolean;
  theme: UiTheme;
  onChangeTheme: (theme: UiTheme) => void;
  onChangeViewMode: (mode: WorkspaceViewMode) => void;
  onSelectPath: (pathId: string) => void;
  onSelectOverview: () => void;
  onSelectLayer: (layerIndex: number) => void;
  onOpenNewPath: () => void;
  onResetCamera: () => void;
  onClearLocalData: () => void;
  onOpenLanding?: () => void;
}

export function StudioHud({
  activePath,
  savedPaths,
  dataSource,
  viewMode,
  tourView,
  activeLayerIndex,
  maxLayerIndex,
  drawerOpen = false,
  theme,
  onChangeTheme,
  onChangeViewMode,
  onSelectPath,
  onSelectOverview,
  onSelectLayer,
  onOpenNewPath,
  onResetCamera,
  onClearLocalData,
  onOpenLanding,
}: StudioHudProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const progress = computePathProgress(activePath);
  const isOpenCode = theme === "opencode";

  return (
    <>
      {/* Top Bar */}
      <header
        className={`pointer-events-none fixed inset-x-0 top-0 z-10 grid grid-cols-1 items-start gap-3 p-4 transition-[padding] duration-200 ${
          drawerOpen
            ? "md:pr-[28rem]"
            : "min-[1680px]:grid-cols-[1fr_auto_1fr]"
        }`}
      >
        {/* Workspace actions — always top-center horizontally */}
        <div
          aria-label="Workspace actions"
          className={`pointer-events-auto row-start-1 flex max-w-full flex-wrap items-center justify-center gap-2 justify-self-center border p-1.5 ${
            !drawerOpen ? "min-[1680px]:col-start-2 min-[1680px]:row-start-1" : ""
          } ${
            isOpenCode
              ? "rounded-[4px] border-[#646262] bg-[#201d1d]"
              : "rounded-xl border-zinc-200 bg-white/95 shadow-xs backdrop-blur-xs"
          }`}
        >
          {/* Theme Switcher */}
          <div
            role="group"
            aria-label="Interface theme"
            className={`flex items-center p-0.5 ${
              isOpenCode
                ? "rounded-[4px] border border-[#646262] bg-[#302c2c]"
                : "rounded-lg bg-[#F4F4F5]"
            }`}
          >
            <button
              type="button"
              onClick={() => onChangeTheme("opencode")}
              className={`px-2 py-1 text-[11px] font-medium transition-colors duration-150 ${
                isOpenCode
                  ? "rounded-[2px] bg-[#201d1d] text-[#fdfcfc]"
                  : "rounded-md text-zinc-600 hover:text-[#18181B]"
              }`}
            >
              OpenCode
            </button>
            <button
              type="button"
              onClick={() => onChangeTheme("studio")}
              className={`px-2 py-1 text-[11px] font-medium transition-colors duration-150 ${
                !isOpenCode
                  ? "rounded-md bg-white text-[#18181B] shadow-xs"
                  : "rounded-[2px] text-[#9a9898] hover:text-[#fdfcfc]"
              }`}
            >
              Studio
            </button>
          </div>

          <div
            role="group"
            aria-label="View mode"
            className={`flex items-center p-0.5 ${
              isOpenCode
                ? "rounded-[4px] border border-[#646262] bg-[#302c2c]"
                : "rounded-lg bg-[#F4F4F5]"
            }`}
          >
            <button
              type="button"
              onClick={() => onChangeViewMode("3d")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 ${
                isOpenCode
                  ? viewMode === "3d"
                    ? "rounded-[2px] bg-[#201d1d] text-[#fdfcfc] focus-visible:outline-[#007aff]"
                    : "rounded-[2px] text-[#9a9898] hover:text-[#fdfcfc] focus-visible:outline-[#007aff]"
                  : viewMode === "3d"
                    ? "rounded-md bg-white text-[#18181B] shadow-xs focus-visible:outline-[#2563EB]"
                    : "rounded-md text-zinc-600 hover:text-[#18181B] focus-visible:outline-[#2563EB]"
              }`}
            >
              <Box className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>3D Graph</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode("list")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 ${
                isOpenCode
                  ? viewMode === "list"
                    ? "rounded-[2px] bg-[#201d1d] text-[#fdfcfc] focus-visible:outline-[#007aff]"
                    : "rounded-[2px] text-[#9a9898] hover:text-[#fdfcfc] focus-visible:outline-[#007aff]"
                  : viewMode === "list"
                    ? "rounded-md bg-white text-[#18181B] shadow-xs focus-visible:outline-[#2563EB]"
                    : "rounded-md text-zinc-600 hover:text-[#18181B] focus-visible:outline-[#2563EB]"
              }`}
            >
              <List className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>List View</span>
            </button>
          </div>

          {viewMode === "3d" && (
            <>
              <div
                role="group"
                aria-label="Camera zoom level"
                className={`hidden md:flex items-center gap-0.5 p-0.5 ${
                  isOpenCode
                    ? "rounded-[4px] border border-[#646262] bg-[#302c2c]"
                    : "rounded-lg bg-[#F4F4F5]"
                }`}
              >
                <button
                  type="button"
                  onClick={onSelectOverview}
                  className={`px-2 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 ${
                    isOpenCode
                      ? tourView === "overview"
                        ? "rounded-[2px] bg-[#201d1d] text-[#fdfcfc] focus-visible:outline-[#007aff]"
                        : "rounded-[2px] text-[#9a9898] hover:text-[#fdfcfc] focus-visible:outline-[#007aff]"
                      : tourView === "overview"
                        ? "rounded-md bg-white text-[#18181B] shadow-xs focus-visible:outline-[#2563EB]"
                        : "rounded-md text-zinc-600 hover:text-[#18181B] focus-visible:outline-[#2563EB]"
                  }`}
                >
                  Overview
                </button>
                {Array.from({ length: maxLayerIndex + 1 }, (_, layerIdx) => (
                  <button
                    key={layerIdx}
                    type="button"
                    onClick={() => onSelectLayer(layerIdx)}
                    className={`px-2 py-1.5 font-mono text-[11px] font-medium transition-colors duration-150 tabular-nums focus-visible:outline-2 ${
                      isOpenCode
                        ? tourView === "layer" && activeLayerIndex === layerIdx
                          ? "rounded-[2px] bg-[#201d1d] text-[#fdfcfc] focus-visible:outline-[#007aff]"
                          : "rounded-[2px] text-[#9a9898] hover:text-[#fdfcfc] focus-visible:outline-[#007aff]"
                        : tourView === "layer" && activeLayerIndex === layerIdx
                          ? "rounded-md bg-white text-[#18181B] shadow-xs focus-visible:outline-[#2563EB]"
                          : "rounded-md text-zinc-600 hover:text-[#18181B] focus-visible:outline-[#2563EB]"
                    }`}
                  >
                    L{layerIdx}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onResetCamera}
                className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-xs font-medium focus-visible:outline-2 ${
                  isOpenCode
                    ? "rounded-[4px] border-[#646262] bg-[#302c2c] text-[#fdfcfc] hover:bg-[#3a3535] focus-visible:outline-[#007aff]"
                    : "rounded-lg border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 focus-visible:outline-[#2563EB]"
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Reset camera</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onOpenNewPath}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium focus-visible:outline-2 ${
              isOpenCode
                ? "rounded-[4px] border border-[#646262] bg-[#201d1d] text-[#fdfcfc] hover:bg-[#302c2c] focus-visible:outline-[#007aff]"
                : "rounded-lg bg-[#18181B] text-white hover:bg-zinc-800 focus-visible:outline-[#2563EB]"
            }`}
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>New path</span>
          </button>

          {confirmClear ? (
            <div className="flex items-center gap-1.5 pl-1">
              <button
                type="button"
                onClick={() => {
                  setConfirmClear(false);
                  onClearLocalData();
                }}
                className={`px-2.5 py-1.5 text-xs font-medium text-white ${
                  isOpenCode
                    ? "rounded-[4px] bg-[#ff3b30] hover:bg-[#d70015]"
                    : "rounded-lg bg-red-600 hover:bg-red-700"
                }`}
              >
                Confirm clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className={`border px-2.5 py-1.5 text-xs font-medium ${
                  isOpenCode
                    ? "rounded-[4px] border-[#646262] bg-[#302c2c] text-[#9a9898] hover:text-[#fdfcfc]"
                    : "rounded-lg border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
                }`}
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              aria-label="Reset / Clear Local Data"
              className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-xs font-medium focus-visible:outline-2 ${
                isOpenCode
                  ? "rounded-[4px] border-[#646262] bg-[#302c2c] text-[#9a9898] hover:border-[#ff3b30] hover:text-[#ff3b30] focus-visible:outline-[#007aff]"
                  : "rounded-lg border-zinc-200 bg-white text-zinc-600 hover:border-red-200 hover:text-red-700 focus-visible:outline-[#2563EB]"
              }`}
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span className="hidden sm:inline">Clear local data</span>
            </button>
          )}
        </div>

        {/* Path selector & progress telemetry */}
        <div
          className={`pointer-events-auto row-start-2 flex max-w-full flex-col gap-2 justify-self-start border px-4 py-3 sm:max-w-lg ${
            !drawerOpen ? "min-[1680px]:col-start-1 min-[1680px]:row-start-1" : ""
          } ${
            isOpenCode
              ? "rounded-[4px] border-[#646262] bg-[#201d1d] text-[#fdfcfc]"
              : "rounded-xl border-zinc-200 bg-white/95 text-[#18181B] shadow-xs backdrop-blur-xs"
          }`}
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <TopicIcon
              slug={activePath.iconKey}
              title={activePath.topic}
              category={activePath.category}
              size={18}
              surfaceHex={isOpenCode ? "#201d1d" : "#FFFFFF"}
            />
            {savedPaths.length > 1 ? (
              <label className="sr-only" htmlFor="path-switcher">
                Active learning path
              </label>
            ) : null}
            {savedPaths.length > 1 ? (
              <select
                id="path-switcher"
                value={activePath.pathId}
                onChange={(e) => onSelectPath(e.target.value)}
                className={`max-w-[230px] border px-2.5 py-1 text-sm font-medium focus:outline-none ${
                  isOpenCode
                    ? "rounded-[4px] border-[#646262] bg-[#302c2c] text-[#fdfcfc] focus:border-[#007aff]"
                    : "rounded-md border-zinc-200 bg-[#F4F4F5] text-[#18181B] focus:border-[#2563EB]"
                }`}
              >
                {savedPaths.map((path) => (
                  <option key={path.pathId} value={path.pathId}>
                    {path.topic}
                  </option>
                ))}
              </select>
            ) : (
              <h1 className="text-sm font-medium truncate max-w-[240px]">
                {activePath.topic}
              </h1>
            )}

            <span
              className={`border px-2 py-0.5 font-mono text-[11px] ${
                isOpenCode
                  ? "rounded-[4px] border-[#646262] bg-[#302c2c] text-[#9a9898]"
                  : "rounded border-zinc-200 bg-[#F4F4F5] text-zinc-600"
              }`}
            >
              {activePath.level}
            </span>

            {dataSource && (
              <span
                className={`border px-2 py-0.5 font-mono text-[11px] ${
                  isOpenCode
                    ? "rounded-[4px] border-[rgba(253,252,252,0.14)] bg-[#201d1d] text-[#9a9898]"
                    : "rounded border-zinc-200 bg-white text-zinc-500"
                }`}
              >
                {dataSource}
              </span>
            )}

            {onOpenLanding && (
              <button
                type="button"
                onClick={onOpenLanding}
                className={`border px-2 py-0.5 font-mono text-[11px] transition-colors duration-150 focus-visible:outline-2 ${
                  isOpenCode
                    ? "rounded-[4px] border-[#646262] bg-[#302c2c] text-[#9a9898] hover:text-[#fdfcfc] focus-visible:outline-[#007aff]"
                    : "rounded border-zinc-200 bg-white text-zinc-600 hover:text-[#18181B] focus-visible:outline-[#2563EB]"
                }`}
              >
                Home
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`h-1.5 w-28 overflow-hidden ${
                isOpenCode
                  ? "rounded-[2px] bg-[#302c2c]"
                  : "rounded-full bg-zinc-200"
              }`}
              aria-hidden="true"
            >
              <div
                className="h-full transition-[width] duration-300"
                style={{
                  width: `${progress.completionPercent}%`,
                  backgroundColor: isOpenCode ? "#30d158" : "#059669",
                  borderRadius: isOpenCode ? "2px" : "9999px",
                }}
              />
            </div>
            <span
              className={`font-mono text-xs tabular-nums ${
                isOpenCode ? "text-[#9a9898]" : "text-zinc-600"
              }`}
            >
              {progress.completedNodes}/{progress.totalNodes} done ·{" "}
              {progress.remainingHours}h left
              {progress.estimatedWeeksRemaining > 0
                ? ` · ~${progress.estimatedWeeksRemaining}w`
                : ""}
            </span>
          </div>
        </div>
      </header>

      {/* Bottom-left Legend (3D View) */}
      {viewMode === "3d" && (
        <div
          aria-label="Node state legend"
          className={`pointer-events-auto fixed bottom-4 left-4 z-10 hidden sm:flex items-center gap-4 border px-3.5 py-2 text-xs ${
            isOpenCode
              ? "rounded-[4px] border-[#646262] bg-[#201d1d] text-[#9a9898]"
              : "rounded-xl border-zinc-200 bg-white/95 text-zinc-600 shadow-xs backdrop-blur-xs"
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`h-2.5 w-2.5 rounded-full border ${
                isOpenCode
                  ? "bg-[#4a4646] border-[#646262]"
                  : "bg-[#D4D4D8] border-zinc-400"
              }`}
            />
            Locked
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`h-2.5 w-2.5 rounded-full ring-2 ${
                isOpenCode
                  ? "bg-[#302c2c] ring-[#007aff]"
                  : "bg-[#18181B] ring-[#2563EB]"
              }`}
            />
            Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: isOpenCode ? "#30d158" : "#059669" }}
            />
            Completed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`h-2.5 w-2.5 rounded-full ring-2 ${
                isOpenCode
                  ? "bg-[#201d1d] ring-[#ff9f0a]"
                  : "bg-white ring-[#D97706]"
              }`}
            />
            Remedial
          </span>
        </div>
      )}
    </>
  );
}
