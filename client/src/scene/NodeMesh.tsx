import { Html } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { type RefObject, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { TopicIcon } from "../icons/index.ts";
import type { LearningNode, NodeCoordinates } from "../types/learningPath.ts";
import {
  BASE_LEADER_HEIGHT_PX,
  HOVER_LEADER_EXTENSION_PX,
  type PinLodMode,
} from "./pinLayout.ts";
import { getSceneThemePalette, type UiTheme } from "./themePalette.ts";

export interface NodeMeshProps {
  node: LearningNode;
  moduleNumber: number;
  position: NodeCoordinates;
  lodMode: PinLodMode;
  leaderHeightPx: number;
  theme: UiTheme;
  isSelected: boolean;
  isHovered: boolean;
  occludeTargets: RefObject<THREE.Object3D>[] | boolean;
  onSelect: (nodeId: string) => void;
  onHoverChange: (nodeId: string | null) => void;
}

interface NodeColors {
  body: string;
  cap: string;
  ring: string;
  line: string;
  ringVisible: boolean;
  opacity: number;
}

function getNodeColors(
  node: LearningNode,
  isSelected: boolean,
  theme: UiTheme
): NodeColors {
  const palette = getSceneThemePalette(theme);

  if (node.status === "completed") {
    return {
      body: palette.completedBody,
      cap: palette.completedCap,
      ring: node.isRemedial
        ? palette.remedialAccent
        : isSelected
          ? palette.selectedAccent
          : palette.completedRing,
      line: node.isRemedial ? palette.remedialAccent : palette.completedBody,
      ringVisible: node.isRemedial || isSelected,
      opacity: 1,
    };
  }

  if (node.status === "available") {
    return {
      body: palette.availableBody,
      cap: palette.availableCap,
      ring: node.isRemedial ? palette.remedialAccent : palette.availableRing,
      line: node.isRemedial ? palette.remedialAccent : palette.availableRing,
      ringVisible: true,
      opacity: 1,
    };
  }

  return {
    body: palette.lockedBody,
    cap: palette.lockedCap,
    ring: node.isRemedial
      ? palette.remedialAccent
      : isSelected
        ? palette.selectedAccent
        : palette.lockedRing,
    line: node.isRemedial ? palette.remedialAccent : palette.lockedLine,
    ringVisible: node.isRemedial || isSelected,
    opacity: 0.92,
  };
}

function getBadgeClasses(
  node: LearningNode,
  isSelected: boolean,
  theme: UiTheme
): string {
  const isOpenCode = theme === "opencode";
  const ringOffset = isOpenCode
    ? "ring-offset-[#201d1d]"
    : "ring-offset-[#F4F4F5]";
  const remedialColor = isOpenCode ? "ring-[#ff9f0a]" : "ring-[#D97706]";
  const selectedColor = isOpenCode ? "ring-[#007aff]" : "ring-[#2563EB]";

  const ringClass = node.isRemedial
    ? `ring-2 ${remedialColor} ring-offset-1 ${ringOffset}`
    : isSelected
      ? `ring-2 ${selectedColor} ring-offset-2 ${ringOffset}`
      : "";

  if (node.status === "completed") {
    return isOpenCode
      ? `bg-[#30d158] text-[#201d1d] border-[#30d158] ${ringClass}`
      : `bg-[#059669] text-white border-[#059669] ${ringClass}`;
  }

  if (node.status === "available") {
    return isOpenCode
      ? `bg-[#302c2c] text-[#fdfcfc] border-[#646262] ${ringClass}`
      : `bg-[#18181B] text-white border-[#18181B] ${ringClass}`;
  }

  return isOpenCode
    ? `bg-[#201d1d] text-[#9a9898] border-[#646262] ${ringClass}`
    : `bg-[#D4D4D8] text-zinc-700 border-zinc-400/80 ${ringClass}`;
}

export function NodeMesh({
  node,
  moduleNumber,
  position,
  lodMode,
  leaderHeightPx,
  theme,
  isSelected,
  isHovered,
  occludeTargets,
  onSelect,
  onHoverChange,
}: NodeMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const targetVec = useMemo(() => new THREE.Vector3(), []);
  const [isOccluded, setIsOccluded] = useState(false);

  const colors = useMemo(
    () => getNodeColors(node, isSelected, theme),
    [node, isSelected, theme]
  );
  const palette = useMemo(() => getSceneThemePalette(theme), [theme]);

  // Smoothly interpolate position on re-layout and puck scale on hover/selection without idle rotation.
  useFrame((_state, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const alpha = Math.min(1, delta * 10);
    targetVec.set(position.x, position.y, position.z);
    group.position.lerp(targetVec, alpha);

    const targetScale = isSelected ? 1.1 : isHovered ? 1.05 : 1;
    group.scale.setScalar(
      THREE.MathUtils.lerp(group.scale.x, targetScale, alpha)
    );
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect(node.id);
  };

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    document.body.style.cursor = "pointer";
    onHoverChange(node.id);
  };

  const handlePointerOut = () => {
    document.body.style.cursor = "auto";
    onHoverChange(null);
  };

  const effectiveLeaderPx =
    (leaderHeightPx || BASE_LEADER_HEIGHT_PX) +
    (isHovered ? HOVER_LEADER_EXTENSION_PX : 0);
  const formattedNumber = String(moduleNumber).padStart(2, "0");

  const showChip = lodMode === "chip" || (lodMode === "badge" && isHovered);
  const showFullCard = lodMode === "card";
  const isOpenCode = theme === "opencode";

  return (
    <group
      ref={groupRef}
      position={[position.x, position.y, position.z]}
      onClick={handleClick}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      {/* Primary architectural puck body */}
      <mesh>
        <cylinderGeometry args={[0.72, 0.78, 0.42, 24]} />
        <meshStandardMaterial
          color={colors.body}
          roughness={0.55}
          metalness={0.08}
          transparent={colors.opacity < 1}
          opacity={colors.opacity}
        />
      </mesh>

      {/* Recessed top surface disc */}
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.58, 0.62, 0.04, 24]} />
        <meshStandardMaterial
          color={colors.cap}
          roughness={0.45}
          metalness={0.05}
        />
      </mesh>

      {/* Single accent/status ring */}
      {colors.ringVisible && (
        <mesh position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry
            args={[isSelected ? 0.96 : 0.88, isSelected ? 0.055 : 0.04, 12, 36]}
          />
          <meshStandardMaterial
            color={colors.ring}
            roughness={0.35}
            metalness={0.1}
          />
        </mesh>
      )}

      {/* Secondary selection halo when a remedial node is also selected */}
      {isSelected && node.isRemedial && (
        <mesh position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.08, 0.035, 10, 36]} />
          <meshStandardMaterial color={palette.selectedAccent} roughness={0.35} />
        </mesh>
      )}

      {/* Pin marker anchored at node top with 1px leader line, badge-only pointer events, and occlusion */}
      <Html
        position={[0, 0.29, 0]}
        occlude={occludeTargets}
        onOcclude={setIsOccluded}
        zIndexRange={isSelected || isHovered ? [45, 25] : [30, 0]}
        style={{
          pointerEvents: "none",
          opacity: isOccluded ? 0 : 1,
          transition: "opacity 140ms ease-out",
        }}
      >
        <div
          className="pointer-events-none relative"
          style={{ width: 0, height: 0 }}
        >
          {/* 1px vertical leader line connecting node top upward to badge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 w-px -translate-x-1/2 transition-[height] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
            style={{
              bottom: "-3px",
              height: `${effectiveLeaderPx + 3}px`,
              backgroundColor: colors.line,
              opacity: node.status === "locked" ? 0.55 : 0.85,
            }}
          />

          {/* Pin head centered at top of leader line */}
          <div
            className="pointer-events-none absolute left-0 flex items-center"
            style={{
              bottom: `${effectiveLeaderPx}px`,
              transform: "translateX(-14px)",
            }}
          >
            {/* Circular mono badge — ONLY element with pointer-events: auto */}
            <button
              type="button"
              aria-label={`Module ${formattedNumber}: ${node.title} (${node.status})`}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(node.id);
              }}
              onMouseEnter={() => onHoverChange(node.id)}
              onMouseLeave={() => onHoverChange(null)}
              className={`pointer-events-auto relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-mono text-[11px] font-medium tabular-nums transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-[var(--plpg-accent)] ${
                isOpenCode ? "" : "shadow-xs"
              } ${getBadgeClasses(node, isSelected, theme)} ${
                isHovered ? "scale-[1.08]" : "scale-100"
              }`}
            >
              <span>{formattedNumber}</span>
              {node.status === "available" && (
                <span
                  aria-hidden="true"
                  className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border"
                  style={{
                    backgroundColor: palette.availableDot,
                    borderColor: palette.ringOffset,
                  }}
                />
              )}
            </button>

            {/* LOD: LAYER title chip or HOVER slide-out title chip */}
            {!showFullCard && (
              <div
                aria-hidden={!showChip}
                className={`pointer-events-none ml-2 flex items-center gap-1.5 border px-2.5 py-1 transition-all duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                  isOpenCode
                    ? "rounded-[4px] border-[#646262] bg-[#302c2c] text-[#fdfcfc]"
                    : "rounded-md border-zinc-200/90 bg-white/95 text-[#18181B] shadow-xs backdrop-blur-xs"
                } ${
                  showChip
                    ? "translate-x-0 opacity-100"
                    : "-translate-x-1.5 opacity-0"
                }`}
                style={{ maxWidth: "184px" }}
              >
                <TopicIcon
                  slug={node.iconKey}
                  title={node.title}
                  category={node.category}
                  size={13}
                  surfaceHex={isOpenCode ? "#302c2c" : "#FFFFFF"}
                />
                <span className="truncate text-xs font-medium">
                  {node.title}
                </span>
                {node.isRemedial && (
                  <span
                    className="shrink-0 font-mono text-[10px]"
                    style={{ color: palette.remedialAccent }}
                  >
                    REM
                  </span>
                )}
              </div>
            )}

            {/* LOD: MODULE full label card for selected node only */}
            {showFullCard && (
              <div
                className={`pointer-events-none absolute bottom-9 left-3.5 -translate-x-1/2 border px-3.5 py-2.5 ${
                  isOpenCode
                    ? "rounded-[4px] border-[#646262] bg-[#302c2c] text-[#fdfcfc]"
                    : "rounded-xl border-zinc-200 bg-white/95 text-[#18181B] shadow-md backdrop-blur-xs"
                }`}
                style={{ width: "216px" }}
              >
                <div
                  className={`flex items-center justify-between gap-2 font-mono text-[10px] tabular-nums ${
                    isOpenCode ? "text-[#9a9898]" : "text-zinc-500"
                  }`}
                >
                  <span className="truncate">{node.id}</span>
                  <span className="shrink-0">{node.estimatedHours}h</span>
                </div>
                <div className="mt-1 flex items-start gap-1.5">
                  <TopicIcon
                    slug={node.iconKey}
                    title={node.title}
                    category={node.category}
                    size={14}
                    surfaceHex={isOpenCode ? "#302c2c" : "#FFFFFF"}
                    className="mt-0.5"
                  />
                  <p className="line-clamp-2 text-xs font-medium leading-snug">
                    {node.title}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </Html>
    </group>
  );
}
