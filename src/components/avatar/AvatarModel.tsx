"use client";

/*
 * three.js AnimationActions and Bones are mutable, imperative objects that R3F expects
 * to be changed inside effects and useFrame. The React Compiler immutability rule does
 * not model that (and the compiler is not enabled), so it is turned off for this file only.
 */
/* eslint-disable react-hooks/immutability */

import { useAnimations, useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { Box3, Euler, LoopOnce, LoopRepeat, Vector3, type AnimationAction, type Bone, type Group, type Object3D } from "three";
import { SkeletonUtils } from "three-stdlib";
import { MODEL_URL } from "@/config/avatar";
import { asset } from "@/lib/asset";
import type { LookTarget } from "./useLookTarget";

const DRACO_PATH = asset("/draco/");
const TARGET_HEIGHT = 1.8;

interface AvatarModelProps {
  reducedMotion: boolean;
  look: RefObject<LookTarget>;
  /** Increment to play the Wave clip once. */
  waveCount: number;
  onReady?: () => void;
}

/** Finds a clip action by name, tolerating "Armature|Idle"-style prefixes. */
function findAction(actions: Record<string, AnimationAction | null>, name: string): AnimationAction | null {
  const key = Object.keys(actions).find((k) => k.toLowerCase().split("|").pop() === name.toLowerCase());
  return key ? (actions[key] ?? null) : null;
}

/** Mixamo bones are "mixamorig:Head", which GLTFLoader sanitizes to "mixamorigHead". */
function findBone(root: Object3D, name: string): Bone | null {
  let found: Bone | null = null;
  root.traverse((o) => {
    if (!found && (o as Bone).isBone && o.name.replace(/[:_]/g, "").toLowerCase() === `mixamorig${name}`.toLowerCase()) {
      found = o as Bone;
    }
  });
  return found;
}

export function AvatarModel({ reducedMotion, look, waveCount, onReady }: AvatarModelProps) {
  const group = useRef<Group>(null);
  const { scene, animations } = useGLTF(MODEL_URL, DRACO_PATH);
  const invalidate = useThree((s) => s.invalidate);

  // Skinned meshes must be cloned with SkeletonUtils so bones bind to the copy.
  const model = useMemo(() => {
    const clone = SkeletonUtils.clone(scene);
    const box = new Box3().setFromObject(clone);
    const size = box.getSize(new Vector3());
    const scale = size.y > 0 ? TARGET_HEIGHT / size.y : 1;
    clone.scale.setScalar(scale);
    const center = box.getCenter(new Vector3());
    clone.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
    clone.traverse((o) => {
      o.frustumCulled = false; // skinned bounds are stale once animated
    });
    return clone;
  }, [scene]);

  const { actions, mixer } = useAnimations(animations, group);

  const rig = useMemo(() => {
    const head = findBone(model, "Head");
    const neck = findBone(model, "Neck");
    const spine = findBone(model, "Spine2");
    const rest = new Map<Bone, Euler>();
    for (const b of [head, neck, spine]) if (b) rest.set(b, b.rotation.clone());
    return { head, neck, spine, rest };
  }, [model]);

  const idle = findAction(actions, "Idle");
  const wave = findAction(actions, "Wave");

  // Idle loop, or a single frozen frame for reduced motion.
  useEffect(() => {
    if (idle) {
      idle.reset().setLoop(LoopRepeat, Infinity).play();
      idle.paused = reducedMotion;
      if (reducedMotion) idle.time = 0;
    }
    mixer.update(0);
    invalidate();
    onReady?.();
    return () => {
      idle?.stop();
    };
  }, [idle, mixer, reducedMotion, invalidate, onReady]);

  // Idle -> Wave -> Idle cross-fade.
  useEffect(() => {
    if (waveCount === 0 || reducedMotion || !wave) return;
    wave.reset().setLoop(LoopOnce, 1);
    wave.clampWhenFinished = true;
    wave.play();
    if (idle) wave.crossFadeFrom(idle, 0.35, true);

    const onFinished = (e: { action: AnimationAction }) => {
      if (e.action !== wave || !idle) return;
      idle.reset().play();
      idle.crossFadeFrom(wave, 0.45, true);
    };
    mixer.addEventListener("finished", onFinished);
    return () => mixer.removeEventListener("finished", onFinished);
  }, [waveCount, wave, idle, mixer, reducedMotion]);

  // Head and upper-body tracking, applied after the mixer writes the pose.
  const smooth = useRef({ x: 0, y: 0 });
  useFrame((_, dt) => {
    if (reducedMotion) return;
    const t = look.current;
    const k = 1 - Math.exp(-dt * 5);
    smooth.current.x += (t.x - smooth.current.x) * k;
    smooth.current.y += (t.y - smooth.current.y) * k;
    const { x, y } = smooth.current;
    const animated = !!idle;

    const apply = (bone: Bone | null, yaw: number, pitch: number) => {
      if (!bone) return;
      const rest = rig.rest.get(bone);
      if (!animated && rest) bone.rotation.copy(rest); // no clip resets the pose for us
      bone.rotation.y += yaw;
      bone.rotation.x += pitch;
    };
    apply(rig.head, x * 0.45, -y * 0.25);
    apply(rig.neck, x * 0.15, -y * 0.08);
    apply(rig.spine, x * 0.12, -y * 0.04);
  });

  return (
    <group ref={group} dispose={null}>
      <primitive object={model} />
    </group>
  );
}

useGLTF.preload(MODEL_URL, DRACO_PATH);
