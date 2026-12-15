import {
  CameraControls,
  CameraControlsImpl,
  type CameraControls as CameraControlsType,
} from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useRef } from "react";
import * as THREE from "three";
import type { TourView } from "../store/pathStore.ts";
import type { LearningNode } from "../types/learningPath.ts";
import type { ComputedGraphLayout } from "../utils/layoutEngine.ts";
import {
  BASE_FOG_FAR,
  BASE_FOG_NEAR,
  type CameraPose,
  FLIGHT_DURATION_MS,
  type Vec3Tuple,
  computeDrawerViewOffsetX,
  computeFlightArcY,
  computeFlightFogRange,
  computeLayerPose,
  computeModulePose,
  computeOverviewPose,
  easeInOutCubic,
} from "./tourLevels.ts";

export interface CameraRigProps {
  activePathId: string;
  nodes: LearningNode[];
  layout: ComputedGraphLayout;
  tourView: TourView;
  activeLayerIndex: number;
  selectedNodeId: string | null;
  resetSignal: number;
  fogRef: RefObject<THREE.Fog | null>;
  onFlightPulse: (reducedMotion: boolean) => void;
  onCameraSettled?: (pose: CameraPose) => void;
}

interface ActiveFlight {
  fromView: TourView;
  toView: TourView;
  fromPos: Vec3Tuple;
  fromTarget: Vec3Tuple;
  toPos: Vec3Tuple;
  toTarget: Vec3Tuple;
  elapsedMs: number;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function CameraRig({
  activePathId,
  nodes,
  layout,
  tourView,
  activeLayerIndex,
  selectedNodeId,
  resetSignal,
  fogRef,
  onFlightPulse,
  onCameraSettled,
}: CameraRigProps) {
  const controlsRef = useRef<CameraControlsType>(null);
  const { camera, size } = useThree();

  const lastPathIdRef = useRef<string | null>(null);
  const lastViewRef = useRef<TourView>("overview");
  const lastTransitionKeyRef = useRef<string>("");
  const flightRef = useRef<ActiveFlight | null>(null);

  const currentOffsetXRef = useRef(0);
  const lastAppliedOffsetRef = useRef(-1);
  const lastViewportRef = useRef({ width: 0, height: 0 });

  // Restrict wheel zoom at OVERVIEW while keeping bounded orbit active across all levels.
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (tourView === "overview") {
      controls.mouseButtons.wheel = CameraControlsImpl.ACTION.NONE;
      controls.touches.two = CameraControlsImpl.ACTION.TOUCH_ROTATE;
    } else {
      controls.mouseButtons.wheel = CameraControlsImpl.ACTION.DOLLY;
      controls.touches.two = CameraControlsImpl.ACTION.TOUCH_DOLLY_TRUCK;
    }
  }, [tourView]);

  // Trigger eased 3-level camera transitions on tourView / layer / module / path / reset changes.
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const aspect = size.height > 0 ? size.width / size.height : 16 / 9;
    const fov =
      camera instanceof THREE.PerspectiveCamera ? camera.fov : 42;

    let targetPose;
    if (tourView === "module" && selectedNodeId && layout.positions[selectedNodeId]) {
      targetPose = computeModulePose(layout.positions[selectedNodeId]);
    } else if (tourView === "layer") {
      targetPose = computeLayerPose(
        nodes,
        layout,
        activeLayerIndex,
        fov,
        aspect
      );
    } else {
      targetPose = computeOverviewPose(layout, fov, aspect);
    }

    const transitionKey = `${activePathId}:${tourView}:${activeLayerIndex}:${selectedNodeId ?? ""}:${resetSignal}`;
    if (lastTransitionKeyRef.current === transitionKey) {
      return;
    }

    const isInitialPathMount = lastPathIdRef.current !== activePathId;
    const fromView = lastViewRef.current;
    lastPathIdRef.current = activePathId;
    lastViewRef.current = tourView;
    lastTransitionKeyRef.current = transitionKey;

    const reducedMotion = prefersReducedMotion();

    if (isInitialPathMount || reducedMotion) {
      flightRef.current = null;
      void controls.setLookAt(
        targetPose.position[0],
        targetPose.position[1],
        targetPose.position[2],
        targetPose.target[0],
        targetPose.target[1],
        targetPose.target[2],
        false
      );
      if (fogRef.current) {
        fogRef.current.near = BASE_FOG_NEAR;
        fogRef.current.far = BASE_FOG_FAR;
      }
      if (!isInitialPathMount && reducedMotion) {
        onFlightPulse(true);
      }
      return;
    }

    const currentPos = new THREE.Vector3();
    const currentTarget = new THREE.Vector3();
    controls.getPosition(currentPos);
    controls.getTarget(currentTarget);

    flightRef.current = {
      fromView,
      toView: tourView,
      fromPos: [currentPos.x, currentPos.y, currentPos.z],
      fromTarget: [currentTarget.x, currentTarget.y, currentTarget.z],
      toPos: targetPose.position,
      toTarget: targetPose.target,
      elapsedMs: 0,
    };

    onFlightPulse(false);
  }, [
    activeLayerIndex,
    activePathId,
    camera,
    fogRef,
    layout,
    nodes,
    onFlightPulse,
    resetSignal,
    selectedNodeId,
    size.height,
    size.width,
    tourView,
  ]);

  // Ensure camera viewOffset resets cleanly when unmounting.
  useEffect(() => {
    return () => {
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.clearViewOffset();
        camera.updateProjectionMatrix();
      }
    };
  }, [camera]);

  useFrame((_state, delta) => {
    const controls = controlsRef.current;

    // 1. Advance active 1.1s eased flight + overview<->layer arc + fog density pulse.
    const flight = flightRef.current;
    if (flight && controls) {
      flight.elapsedMs += Math.min(delta, 0.05) * 1000;
      const rawT = Math.min(1, flight.elapsedMs / FLIGHT_DURATION_MS);
      const easedT = easeInOutCubic(rawT);

      const arcY = computeFlightArcY(flight.fromView, flight.toView, easedT);
      const px = THREE.MathUtils.lerp(flight.fromPos[0], flight.toPos[0], easedT);
      const py =
        THREE.MathUtils.lerp(flight.fromPos[1], flight.toPos[1], easedT) + arcY;
      const pz = THREE.MathUtils.lerp(flight.fromPos[2], flight.toPos[2], easedT);

      const tx = THREE.MathUtils.lerp(
        flight.fromTarget[0],
        flight.toTarget[0],
        easedT
      );
      const ty = THREE.MathUtils.lerp(
        flight.fromTarget[1],
        flight.toTarget[1],
        easedT
      );
      const tz = THREE.MathUtils.lerp(
        flight.fromTarget[2],
        flight.toTarget[2],
        easedT
      );

      void controls.setLookAt(px, py, pz, tx, ty, tz, false);

      if (fogRef.current) {
        const fogRange = computeFlightFogRange(rawT);
        fogRef.current.near = fogRange.near;
        fogRef.current.far = fogRange.far;
      }

      if (rawT >= 1) {
        flightRef.current = null;
        if (fogRef.current) {
          fogRef.current.near = BASE_FOG_NEAR;
          fogRef.current.far = BASE_FOG_FAR;
        }
      }
    }

    // 2. Smoothly shift PerspectiveCamera viewOffset horizontally when NodeDrawer is open.
    if (camera instanceof THREE.PerspectiveCamera && size.width > 0 && size.height > 0) {
      const desiredOffsetX = computeDrawerViewOffsetX(
        size.width,
        tourView === "module" && Boolean(selectedNodeId)
      );

      if (prefersReducedMotion()) {
        currentOffsetXRef.current = desiredOffsetX;
      } else {
        currentOffsetXRef.current = THREE.MathUtils.lerp(
          currentOffsetXRef.current,
          desiredOffsetX,
          Math.min(1, delta * 9)
        );
        if (Math.abs(currentOffsetXRef.current - desiredOffsetX) < 0.35) {
          currentOffsetXRef.current = desiredOffsetX;
        }
      }

      const sizeChanged =
        lastViewportRef.current.width !== size.width ||
        lastViewportRef.current.height !== size.height;
      const offsetChanged =
        Math.abs(lastAppliedOffsetRef.current - currentOffsetXRef.current) > 0.25;

      if (sizeChanged || offsetChanged) {
        lastViewportRef.current = { width: size.width, height: size.height };
        lastAppliedOffsetRef.current = currentOffsetXRef.current;

        if (currentOffsetXRef.current > 0.25) {
          camera.setViewOffset(
            size.width,
            size.height,
            currentOffsetXRef.current,
            0,
            size.width,
            size.height
          );
        } else {
          camera.clearViewOffset();
        }
        camera.updateProjectionMatrix();
      }
    }
  });

  return (
    <CameraControls
      ref={controlsRef}
      makeDefault
      smoothTime={0.45}
      minDistance={5}
      maxDistance={45}
      minPolarAngle={0.22}
      maxPolarAngle={Math.PI / 2 - 0.06}
      minAzimuthAngle={-Math.PI * 0.48}
      maxAzimuthAngle={Math.PI * 0.48}
      onControlStart={() => {
        // Cancel automated flight immediately if the user grabs the camera.
        if (flightRef.current) {
          flightRef.current = null;
          if (fogRef.current) {
            fogRef.current.near = BASE_FOG_NEAR;
            fogRef.current.far = BASE_FOG_FAR;
          }
        }
      }}
      onRest={() => {
        const controls = controlsRef.current;
        if (!controls || !onCameraSettled || flightRef.current) return;
        const pos = new THREE.Vector3();
        const target = new THREE.Vector3();
        controls.getPosition(pos);
        controls.getTarget(target);
        onCameraSettled({
          position: [pos.x, pos.y, pos.z],
          target: [target.x, target.y, target.z],
        });
      }}
    />
  );
}
