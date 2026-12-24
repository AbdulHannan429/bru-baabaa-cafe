import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createBotanicalLeafGeometry,
  createChocolateSquareGeometry,
  createCoffeeBeanGeometry,
} from './proceduralTextures';

export interface CulinaryAmbientModelProps {
  scrollProgressRef: React.MutableRefObject<number>;
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  prefersReducedMotion: boolean;
  isMobileViewport: boolean;
}

type AmbientKind = 'bean' | 'leaf' | 'chocolate' | 'citrus' | 'ceramic-ring';

interface AmbientSlot {
  id: number;
  kind: AmbientKind;
  xRatio: number; // fraction of half-viewport width (kept in side margins so text stays legible)
  yBase: number;
  z: number;
  depthFactor: number;
  scale: number;
  speed: number;
  amp: number;
  phase: number;
  spin: [number, number, number];
}

const AMBIENT_SLOTS: AmbientSlot[] = [
  { id: 1, kind: 'bean', xRatio: -0.85, yBase: 2.35, z: -0.45, depthFactor: 1.15, scale: 0.95, speed: 0.62, amp: 0.16, phase: 0.3, spin: [0.18, 0.25, 0.08] },
  { id: 2, kind: 'leaf', xRatio: 0.87, yBase: 1.95, z: -0.15, depthFactor: 1.35, scale: 1.02, speed: 0.54, amp: 0.18, phase: 1.4, spin: [0.12, -0.22, 0.14] },
  { id: 3, kind: 'citrus', xRatio: -0.89, yBase: 0.72, z: -1.15, depthFactor: 0.82, scale: 0.78, speed: 0.48, amp: 0.14, phase: 2.1, spin: [0.14, 0.18, -0.1] },
  { id: 4, kind: 'chocolate', xRatio: 0.85, yBase: 0.45, z: -0.35, depthFactor: 1.25, scale: 0.84, speed: 0.58, amp: 0.15, phase: 3.2, spin: [-0.15, 0.24, 0.12] },
  { id: 5, kind: 'bean', xRatio: -0.83, yBase: -0.95, z: -0.1, depthFactor: 1.42, scale: 0.88, speed: 0.68, amp: 0.14, phase: 4.1, spin: [0.22, -0.18, 0.16] },
  { id: 6, kind: 'ceramic-ring', xRatio: 0.88, yBase: -1.18, z: -1.45, depthFactor: 0.68, scale: 0.92, speed: 0.44, amp: 0.12, phase: 5.0, spin: [0.11, 0.14, -0.09] },
  { id: 7, kind: 'leaf', xRatio: -0.86, yBase: -2.35, z: -0.78, depthFactor: 0.96, scale: 0.96, speed: 0.56, amp: 0.16, phase: 0.9, spin: [-0.14, 0.2, 0.11] },
  { id: 8, kind: 'bean', xRatio: 0.83, yBase: -2.55, z: -0.28, depthFactor: 1.28, scale: 0.92, speed: 0.64, amp: 0.15, phase: 2.6, spin: [0.19, 0.28, -0.12] },
  { id: 9, kind: 'chocolate', xRatio: -0.8, yBase: 3.45, z: -1.25, depthFactor: 0.76, scale: 0.78, speed: 0.5, amp: 0.14, phase: 3.7, spin: [0.14, -0.2, 0.15] },
  { id: 10, kind: 'leaf', xRatio: 0.82, yBase: 3.6, z: -0.92, depthFactor: 0.92, scale: 0.86, speed: 0.52, amp: 0.15, phase: 4.8, spin: [-0.12, 0.19, 0.1] },
];

export const CulinaryAmbientModel: React.FC<CulinaryAmbientModelProps> = ({
  scrollProgressRef,
  mouseRef,
  prefersReducedMotion,
  isMobileViewport,
}) => {
  const { viewport } = useThree();
  const rootGroupRef = useRef<THREE.Group>(null);
  const itemRefs = useRef<Array<THREE.Group | null>>([]);

  const geometries = useMemo(
    () => ({
      bean: createCoffeeBeanGeometry(),
      leaf: createBotanicalLeafGeometry(),
      chocolate: createChocolateSquareGeometry(),
      citrusRind: new THREE.CylinderGeometry(0.24, 0.24, 0.045, 22),
      citrusPulp: new THREE.CylinderGeometry(0.19, 0.19, 0.052, 22),
      ceramicRing: new THREE.TorusGeometry(0.22, 0.055, 14, 28),
    }),
    []
  );

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  const activeSlots = useMemo(
    () => (isMobileViewport ? AMBIENT_SLOTS.slice(0, 6) : AMBIENT_SLOTS),
    [isMobileViewport]
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = prefersReducedMotion ? 0 : state.clock.getElapsedTime();
    const scrollP = scrollProgressRef.current;

    if (rootGroupRef.current) {
      const targetY = (scrollP - 0.5) * 2.2;
      rootGroupRef.current.position.y = THREE.MathUtils.damp(
        rootGroupRef.current.position.y,
        targetY,
        3.8,
        dt
      );
      rootGroupRef.current.rotation.y = THREE.MathUtils.damp(
        rootGroupRef.current.rotation.y,
        mouseRef.current.x * 0.09 + Math.sin(scrollP * Math.PI * 1.5) * 0.08,
        3.2,
        dt
      );
      rootGroupRef.current.rotation.x = THREE.MathUtils.damp(
        rootGroupRef.current.rotation.x,
        -mouseRef.current.y * 0.055,
        3.2,
        dt
      );
    }

    const halfW = viewport.width * 0.5;
    for (let i = 0; i < activeSlots.length; i++) {
      const slot = activeSlots[i];
      const node = itemRefs.current[i];
      if (!node) continue;

      const arcAngle = scrollP * Math.PI * 2.1 + slot.phase;
      const xPos =
        slot.xRatio * halfW +
        Math.sin(t * 0.36 + slot.phase) * 0.09 +
        Math.cos(arcAngle) * 0.14 * slot.depthFactor +
        mouseRef.current.x * 0.15 * slot.depthFactor;
      const yWrap = ((slot.yBase + scrollP * 2.15 * slot.depthFactor + 4) % 7.8) - 3.9;
      const yPos =
        yWrap +
        Math.sin(t * slot.speed + slot.phase) * slot.amp +
        mouseRef.current.y * 0.11 * slot.depthFactor;
      const zPos =
        slot.z + Math.sin(arcAngle) * 0.42 * slot.depthFactor + Math.cos(t * 0.32 + slot.phase) * 0.08;

      node.position.set(xPos, yPos, zPos);
      node.rotation.set(
        t * slot.spin[0] + slot.phase + scrollP * 0.85,
        t * slot.spin[1] + scrollP * 2.1 * slot.depthFactor,
        t * slot.spin[2] + Math.sin(arcAngle) * 0.18
      );
    }
  });

  return (
    <group ref={rootGroupRef}>
      {activeSlots.map((slot, idx) => (
        <group
          key={slot.id}
          ref={(el) => {
            itemRefs.current[idx] = el;
          }}
          scale={isMobileViewport ? slot.scale * 0.7 : slot.scale}
        >
          {slot.kind === 'bean' && (
            <mesh geometry={geometries.bean}>
              <meshStandardMaterial color="#3A2113" roughness={0.42} metalness={0.06} />
            </mesh>
          )}
          {slot.kind === 'leaf' && (
            <mesh geometry={geometries.leaf}>
              <meshStandardMaterial color="#4D7843" roughness={0.48} />
            </mesh>
          )}
          {slot.kind === 'chocolate' && (
            <mesh geometry={geometries.chocolate}>
              <meshPhysicalMaterial color="#452113" roughness={0.26} clearcoat={0.55} />
            </mesh>
          )}
          {slot.kind === 'citrus' && (
            <group>
              <mesh geometry={geometries.citrusRind} rotation={[Math.PI / 2, 0, 0]}>
                <meshStandardMaterial color="#D97A1B" roughness={0.46} />
              </mesh>
              <mesh geometry={geometries.citrusPulp} rotation={[Math.PI / 2, 0, 0]}>
                <meshStandardMaterial color="#F6B03C" roughness={0.32} />
              </mesh>
            </group>
          )}
          {slot.kind === 'ceramic-ring' && (
            <mesh geometry={geometries.ceramicRing} rotation={[0.5, 0.3, 0]}>
              <meshStandardMaterial color="#DFC9AE" roughness={0.42} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
};
