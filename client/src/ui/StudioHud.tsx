import { motion, useReducedMotion } from "framer-motion";
import { Box, Home, List, Moon, Plus, RotateCcw, Sun, Trash2 } from "lucide-react";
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

const EASE_CURVE = [0.22, 1, 0.36, 1] as const;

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
  const shouldReduceMotion = useReducedMotion();
  const [confirmClear, setConfirmClear] = useState(false);
  const progress = computePathProgress(activePath);
  const isLight = theme === "studio";
  const surfaceHex = isLight ? "#fcfbf9" : "#14171f";

  const pillTransition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.22, ease: EASE_CURVE };

  return (
    <>
      {/* Top Bar */}
      <header
        className={`pointer-events-none fixed inset-x-0 top-0 z-10 grid grid-cols-1 items-start gap-3 p-4 transition-[padding] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          drawerOpen
            ? "md:pr-[28rem]"
            : "min-[1680px]:grid-cols-[1fr_auto_1fr]"
        }`}
      >
        {/* Workspace actions — always top-center horizontally */}
        <div
          aria-label="Workspace actions"
          className={`pointer-events-auto row-start-1 flex max-w-full flex-wrap items-center justify-center gap-1.5 justify-self-center rounded-[12px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-surface)]/90 p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.12)] backdrop-blur-md ${
            !drawerOpen ? "min-[1680px]:col-start-2 min-[1680px]:row-start-1" : ""
          }`}
        >
          {/* Theme Switcher */}
          <div
            role="group"
            aria-label="Interface theme"
            className="flex items-center rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] p-0.5"
          >
            <button
              type="button"
              onClick={() => onChangeTheme("opencode")}
              aria-label="Dark theme"
              className={`relative inline-flex items-center gap-1 rounded-[6px] px-2 py-1 text-[11px] font-medium transition-colors duration-150 ${
                !isLight
                  ? "text-[var(--plpg-text-primary)]"
                  : "text-[var(--plpg-text-muted)] hover:text-[var(--plpg-text-secondary)]"
              }`}
            >
              {!isLight && (
                <motion.span
                  layoutId="hud-theme-pill"
                  transition={pillTransition}
                  className="absolute inset-0 rounded-[6px] bg-[var(--plpg-bg-elevated)] shadow-2xs"
                />
              )}
              <Moon className="relative z-10 h-3 w-3" strokeWidth={1.5} />
              <span className="relative z-10">Dark</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTheme("studio")}
              aria-label="Light theme"
              className={`relative inline-flex items-center gap-1 rounded-[6px] px-2 py-1 text-[11px] font-medium transition-colors duration-150 ${
                isLight
                  ? "text-[var(--plpg-text-primary)]"
                  : "text-[var(--plpg-text-muted)] hover:text-[var(--plpg-text-secondary)]"
              }`}
            >
              {isLight && (
                <motion.span
                  layoutId="hud-theme-pill"
                  transition={pillTransition}
                  className="absolute inset-0 rounded-[6px] bg-[var(--plpg-bg-elevated)] shadow-2xs"
                />
              )}
              <Sun className="relative z-10 h-3 w-3" strokeWidth={1.5} />
              <span className="relative z-10">Light</span>
            </button>
          </div>

          {/* View Mode */}
          <div
            role="group"
            aria-label="View mode"
            className="flex items-center rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] p-0.5"
          >
            <button
              type="button"
              onClick={() => onChangeViewMode("3d")}
              className={`relative inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)] ${
                viewMode === "3d"
                  ? "text-[var(--plpg-text-primary)]"
                  : "text-[var(--plpg-text-muted)] hover:text-[var(--plpg-text-secondary)]"
              }`}
            >
              {viewMode === "3d" && (
                <motion.span
                  layoutId="hud-view-pill"
                  transition={pillTransition}
                  className="absolute inset-0 rounded-[6px] bg-[var(--plpg-bg-elevated)] shadow-2xs"
                />
              )}
              <Box className="relative z-10 h-3.5 w-3.5" strokeWidth={1.5} />
              <span className="relative z-10">3D Graph</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode("list")}
              className={`relative inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)] ${
                viewMode === "list"
                  ? "text-[var(--plpg-text-primary)]"
                  : "text-[var(--plpg-text-muted)] hover:text-[var(--plpg-text-secondary)]"
              }`}
            >
              {viewMode === "list" && (
                <motion.span
                  layoutId="hud-view-pill"
                  transition={pillTransition}
                  className="absolute inset-0 rounded-[6px] bg-[var(--plpg-bg-elevated)] shadow-2xs"
                />
              )}
              <List className="relative z-10 h-3.5 w-3.5" strokeWidth={1.5} />
              <span className="relative z-10">List View</span>
            </button>
          </div>

          {viewMode === "3d" && (
            <>
              <div
                role="group"
                aria-label="Camera zoom level"
                className="hidden md:flex items-center gap-0.5 rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] p-0.5"
              >
                <button
                  type="button"
                  onClick={onSelectOverview}
                  className={`relative rounded-[6px] px-2 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)] ${
                    tourView === "overview"
                      ? "text-[var(--plpg-text-primary)]"
                      : "text-[var(--plpg-text-muted)] hover:text-[var(--plpg-text-secondary)]"
                  }`}
                >
                  {tourView === "overview" && (
                    <motion.span
                      layoutId="hud-layer-pill"
                      transition={pillTransition}
                      className="absolute inset-0 rounded-[6px] bg-[var(--plpg-bg-elevated)] shadow-2xs"
                    />
                  )}
                  <span className="relative z-10">Overview</span>
                </button>
                {Array.from({ length: maxLayerIndex + 1 }, (_, layerIdx) => {
                  const isActiveLayer =
                    tourView === "layer" && activeLayerIndex === layerIdx;
                  return (
                    <button
                      key={layerIdx}
                      type="button"
                      onClick={() => onSelectLayer(layerIdx)}
                      className={`relative rounded-[6px] px-2 py-1 font-mono text-[11px] font-medium transition-colors duration-150 tabular-nums focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)] ${
                        isActiveLayer
                          ? "text-[var(--plpg-text-primary)]"
                          : "text-[var(--plpg-text-muted)] hover:text-[var(--plpg-text-secondary)]"
                      }`}
                    >
                      {isActiveLayer && (
                        <motion.span
                          layoutId="hud-layer-pill"
                          transition={pillTransition}
                          className="absolute inset-0 rounded-[6px] bg-[var(--plpg-bg-elevated)] shadow-2xs"
                        />
                      )}
                      <span className="relative z-10">L{layerIdx}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onResetCamera}
                title="Reset camera"
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--plpg-text-secondary)] transition-[background-color,border-color,color,transform] duration-150 hover:border-[var(--plpg-border-strong)] hover:text-[var(--plpg-text-primary)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)]"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span className="hidden lg:inline">Reset</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onOpenNewPath}
            className="inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--plpg-accent-solid)] px-3 py-1.5 text-xs font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-[background-color,transform] duration-150 hover:bg-[var(--plpg-accent-hover)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>New path</span>
          </button>

          {confirmClear ? (
            <div className="flex items-center gap-1 pl-1">
              <button
                type="button"
                onClick={() => {
                  setConfirmClear(false);
                  onClearLocalData();
                }}
                className="rounded-[7px] bg-[var(--plpg-danger)] px-2.5 py-1.5 text-xs font-medium text-white transition-opacity duration-150 hover:opacity-90"
              >
                Confirm clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-[7px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--plpg-text-secondary)] hover:text-[var(--plpg-text-primary)]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              aria-label="Reset / Clear Local Data"
              title="Clear local data"
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--plpg-text-muted)] transition-[border-color,color] duration-150 hover:border-[var(--plpg-danger)]/40 hover:text-[var(--plpg-danger)] focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)]"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span className="hidden xl:inline">Clear</span>
            </button>
          )}
        </div>

        {/* Path selector & progress telemetry */}
        <div
          className={`pointer-events-auto row-start-2 flex max-w-full flex-col gap-2 justify-self-start rounded-[12px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-surface)]/90 px-4 py-3 text-[var(--plpg-text-primary)] shadow-[0_8px_24px_rgba(0,0,0,0.12)] backdrop-blur-md sm:max-w-lg ${
            !drawerOpen ? "min-[1680px]:col-start-1 min-[1680px]:row-start-1" : ""
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <TopicIcon
              slug={activePath.iconKey}
              title={activePath.topic}
              category={activePath.category}
              size={18}
              surfaceHex={surfaceHex}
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
                className="max-w-[220px] rounded-[7px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] px-2.5 py-1 text-sm font-medium text-[var(--plpg-text-primary)] focus:border-[var(--plpg-accent)] focus:outline-none"
              >
                {savedPaths.map((path) => (
                  <option key={path.pathId} value={path.pathId}>
                    {path.topic}
                  </option>
                ))}
              </select>
            ) : (
              <h1 className="max-w-[240px] truncate text-sm font-medium">
                {activePath.topic}
              </h1>
            )}

            <span className="rounded-[5px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] px-2 py-0.5 font-mono text-[11px] text-[var(--plpg-text-secondary)]">
              {activePath.level}
            </span>

            {dataSource && (
              <span className="rounded-[5px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] px-2 py-0.5 font-mono text-[11px] text-[var(--plpg-text-muted)]">
                {dataSource}
              </span>
            )}

            {onOpenLanding && (
              <button
                type="button"
                onClick={onOpenLanding}
                title="Back to landing page"
                className="inline-flex items-center gap-1 rounded-[5px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-canvas)] px-2 py-0.5 font-mono text-[11px] text-[var(--plpg-text-secondary)] transition-colors duration-150 hover:border-[var(--plpg-border-strong)] hover:text-[var(--plpg-text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)]"
              >
                <Home className="h-3 w-3" strokeWidth={1.5} />
                <span>Home</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div
              className="h-1.5 w-28 overflow-hidden rounded-full bg-[var(--plpg-border-subtle)]"
              aria-hidden="true"
            >
              <div
                className="h-full rounded-full bg-[var(--plpg-success)] transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ width: `${progress.completionPercent}%` }}
              />
            </div>
            <span className="font-mono text-xs text-[var(--plpg-text-secondary)] tabular-nums">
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
          className="pointer-events-auto fixed bottom-4 left-4 z-10 hidden sm:flex items-center gap-4 rounded-[10px] border border-[var(--plpg-border-subtle)] bg-[var(--plpg-bg-surface)]/90 px-3.5 py-2 text-xs text-[var(--plpg-text-secondary)] shadow-[0_6px_18px_rgba(0,0,0,0.1)] backdrop-blur-md"
        >
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full border"
              style={{
                backgroundColor: isLight ? "#dcd9d2" : "#272c38",
                borderColor: isLight ? "#a9a59c" : "#464f63",
              }}
            />
            Locked
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full ring-2"
              style={{
                backgroundColor: isLight ? "#1f232c" : "#1a1e28",
                ["--tw-ring-color" as string]: isLight ? "#3b6fd8" : "#5b8def",
              }}
            />
            Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--plpg-success)]" />
            Completed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full ring-2"
              style={{
                backgroundColor: isLight ? "#ffffff" : "#14171f",
                ["--tw-ring-color" as string]: isLight ? "#b87b28" : "#d49a45",
              }}
            />
            Remedial
          </span>
        </div>
      )}
    </>
  );
}
