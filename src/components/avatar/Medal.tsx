"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { ExtrudeGeometry, MathUtils, type Group, type Mesh } from "three";
import { starShape } from "../scene/shapes";
import { rimMaterial } from "./rim";

const GOLD = { color: "#f2b035", metalness: 0.45, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.2, vertexColors: false };
/** Middle of the chest, so the shrunken ribbon hides inside the sweater. */
const CORE = [0, -1.05, -0.06] as const;

interface MedalProps {
  /** The `ribbon` part of the character model. */
  ribbon: Mesh;
  visible: boolean;
  reducedMotion: boolean;
}

/** Gold medal around his neck, worn in the Awards section. */
export function Medal({ ribbon, visible, reducedMotion }: MedalProps) {
  const band = useRef<Group>(null);
  const disc = useRef<Group>(null);
  const on = useRef(0);
  const parts = useMemo(
    () => ({
      cloth: rimMaterial({ color: "#7c4dff", roughness: 0.6 }, { strength: 0.7 }),
      gold: rimMaterial(GOLD, { strength: 0.3 }),
      pale: rimMaterial({ ...GOLD, color: "#fff0b8" }, { strength: 0 }),
      star: new ExtrudeGeometry(starShape(0.068, 0.031), { depth: 0.008, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.006, bevelSegments: 3 }),
    }),
    [],
  );
  useFrame(({ clock }, rawDt) => {
    const goal = visible ? 1 : 0;
    on.current = reducedMotion ? goal : MathUtils.damp(on.current, goal, 6, Math.min(rawDt, 0.05));
    const v = on.current;
    if (band.current) {
      band.current.visible = v > 0.02;
      band.current.scale.setScalar(MathUtils.lerp(0.9, 1, v));
    }
    if (disc.current) {
      disc.current.scale.setScalar(Math.max(0.0001, v));
      disc.current.rotation.z = reducedMotion ? 0 : Math.sin(clock.elapsedTime * 1.5) * 0.05;
    }
  });
  return (
    <group>
      <group position={CORE}>
        <group ref={band}>
          <mesh geometry={ribbon.geometry} material={parts.cloth} position={[-CORE[0], -CORE[1], -CORE[2]]} scale={ribbon.scale} />
        </group>
      </group>
      {/* Hangs from the point of the ribbon and lies back against the chest. */}
      <group ref={disc} position={[0, -1.115, 0.328]} scale={0.0001}>
        <group rotation={[-0.36, 0, 0]}>
          <mesh material={parts.gold} position={[0, -0.01, 0.012]}>
            <torusGeometry args={[0.03, 0.009, 12, 32]} />
          </mesh>
          <mesh material={parts.gold} position={[0, -0.15, 0.012]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.115, 0.115, 0.024, 56]} />
          </mesh>
          <mesh material={parts.gold} position={[0, -0.15, 0.024]}>
            <torusGeometry args={[0.108, 0.014, 14, 56]} />
          </mesh>
          <mesh geometry={parts.star} material={parts.pale} position={[0, -0.153, 0.026]} />
        </group>
      </group>
    </group>
  );
}
