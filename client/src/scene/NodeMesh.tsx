import { Html } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { LearningNode, NodeCoordinates } from "../types/learningPath.ts";

export interface NodeMeshProps {
  node: LearningNode;
  position: NodeCoordinates;
  isSelected: boolean;
  isHovered: boolean;
  onSelect: (nodeId: string) => void;
  onHoverChange: (nodeId: string | null) => void;
}

interface NodePalette {
  body: string;
  cap: string;
  ring: string;
  dot: string;
  ringVisible: boolean;
  opacity: number;
}

function getNodePalette(
  node: LearningNode,
  isSelected: boolean
): NodePalette {
  if (node.status === "completed") {
    return {
      body: "#059669",
      cap: "#10B981",
      ring: node.isRemedial ? "#D97706" : isSelected ? "#2563EB" : "#047857",
      dot: "#059669",
      ringVisible: node.isRemedial || isSelected,
      opacity: 1,
    };
  }

  if (node.status === "available") {
    return {
      body: "#18181B",
      cap: "#27272A",
      ring: node.isRemedial ? "#D97706" : "#2563EB",
      dot: node.isRemedial ? "#D97706" : "#2563EB",
      ringVisible: true,
      opacity: 1,
    };
  }

  // Locked
  return {
    body: "#D4D4D8",
    cap: "#E4E4E7",
    ring: node.isRemedial ? "#D97706" : isSelected ? "#2563EB" : "#A1A1AA",
    dot: node.isRemedial ? "#D97706" : "#A1A1AA",
    ringVisible: node.isRemedial || isSelected,
    opacity: 0.92,
  };
}

export function NodeMesh({
  node,
  position,
  isSelected,
  isHovered,
  onSelect,
  onHoverChange,
}: NodeMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const targetVec = useMemo(() => new THREE.Vector3(), []);

  const palette = useMemo(
    () => getNodePalette(node, isSelected),
    [node, isSelected]
  );

  // Smoothly interpolate position on re-layout and scale on hover/selection without idle rotation.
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
          color={palette.body}
          roughness={0.55}
          metalness={0.08}
          transparent={palette.opacity < 1}
          opacity={palette.opacity}
        />
      </mesh>

      {/* Recessed top surface disc */}
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.58, 0.62, 0.04, 24]} />
        <meshStandardMaterial
          color={palette.cap}
          roughness={0.45}
          metalness={0.05}
        />
      </mesh>

      {/* Single accent/status ring (cobalt for available/selected, amber for remedial) */}
      {palette.ringVisible && (
        <mesh position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry
            args={[isSelected ? 0.96 : 0.88, isSelected ? 0.055 : 0.04, 12, 36]}
          />
          <meshStandardMaterial
            color={palette.ring}
            roughness={0.35}
            metalness={0.1}
          />
        </mesh>
      )}

      {/* Subtle secondary selection halo when a remedial node is also selected */}
      {isSelected && node.isRemedial && (
        <mesh position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.08, 0.035, 10, 36]} />
          <meshStandardMaterial color="#2563EB" roughness={0.35} />
        </mesh>
      )}

      {/* Compact studio label */}
      <Html
        position={[0, 0.62, 0]}
        center
        zIndexRange={[20, 0]}
        style={{ pointerEvents: "auto" }}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(node.id);
          }}
          className={`group flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-colors duration-150 select-none ${
            isSelected
              ? "border-[#2563EB] bg-white text-[#18181B] shadow-md"
              : isHovered
                ? "border-zinc-400 bg-white text-[#18181B] shadow-sm"
                : node.status === "locked"
                  ? "border-zinc-200/90 bg-white/90 text-zinc-500 shadow-xs"
                  : "border-zinc-200 bg-white/95 text-[#18181B] shadow-xs"
          }`}
          style={{ minWidth: "136px", maxWidth: "184px" }}
        >
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: palette.dot }}
            aria-hidden="true"
          />
          <span className="min-w-0 flex-1">
            <span className="flex items-center justify-between gap-2 font-mono text-[10px] leading-tight text-zinc-500 tabular-nums">
              <span className="truncate">{node.id}</span>
              <span className="shrink-0">{node.estimatedHours}h</span>
            </span>
            <span className="mt-0.5 block truncate text-xs font-medium leading-snug">
              {node.title}
            </span>
          </span>
        </button>
      </Html>
    </group>
  );
}
