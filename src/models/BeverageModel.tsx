import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { HeroBeverageId } from '../data/menuData';
import {
  createBotanicalLeafGeometry,
  createCeramicSpeckleTexture,
  createChocolateSquareGeometry,
  createCoffeeBeanGeometry,
  createLatteArtTexture,
  createStrawberryGeometry,
  createWhippedCreamDomeGeometry,
} from './proceduralTextures';

export interface BeverageModelProps {
  activeDrinkId: HeroBeverageId;
  activeIndex: number;
  swipeOffsetPx: number;
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  enableShadows: boolean;
  prefersReducedMotion: boolean;
  introRevealed: boolean;
}

interface FloatingItemSpec {
  id: number;
  pos: [number, number, number];
  rot: [number, number, number];
  scale: number;
  speed: number;
  amp: number;
  phase: number;
  spin: [number, number, number];
}

const ORBIT_SLOTS: FloatingItemSpec[] = [
  { id: 1, pos: [-1.75, 1.25, 0.55], rot: [0.4, 0.6, 0.2], scale: 1.05, speed: 0.9, amp: 0.14, phase: 0.2, spin: [0.22, 0.35, 0.1] },
  { id: 2, pos: [1.85, 1.05, -0.35], rot: [-0.4, 1.1, 0.5], scale: 0.95, speed: 0.85, amp: 0.12, phase: 1.4, spin: [-0.18, 0.28, 0.14] },
  { id: 3, pos: [-1.95, -0.25, 0.75], rot: [0.8, -0.5, 0.4], scale: 0.92, speed: 1.05, amp: 0.15, phase: 2.3, spin: [0.25, -0.22, 0.16] },
  { id: 4, pos: [1.72, -0.55, 0.68], rot: [0.3, 1.6, -0.4], scale: 1.0, speed: 0.95, amp: 0.13, phase: 3.1, spin: [0.16, 0.26, -0.14] },
  { id: 5, pos: [-1.25, -1.25, -0.4], rot: [-0.5, 0.4, 0.9], scale: 0.88, speed: 1.1, amp: 0.12, phase: 4.2, spin: [-0.2, 0.3, 0.12] },
  { id: 6, pos: [1.35, 1.58, 0.45], rot: [0.6, -0.8, 0.3], scale: 0.9, speed: 0.82, amp: 0.15, phase: 5.1, spin: [0.15, -0.25, 0.2] },
  { id: 7, pos: [-1.15, 1.72, -0.65], rot: [0.2, 0.9, -0.5], scale: 0.85, speed: 0.92, amp: 0.11, phase: 0.8, spin: [0.24, 0.18, -0.15] },
  { id: 8, pos: [1.55, -1.32, -0.55], rot: [-0.6, 0.3, 0.7], scale: 0.96, speed: 1.02, amp: 0.14, phase: 2.7, spin: [-0.14, 0.24, 0.18] },
  { id: 9, pos: [0.15, 1.92, -0.8], rot: [0.5, 0.2, 0.4], scale: 0.82, speed: 0.88, amp: 0.12, phase: 1.9, spin: [0.2, 0.2, 0.1] },
  { id: 10, pos: [-0.45, -1.48, 0.85], rot: [-0.3, 1.2, -0.3], scale: 0.84, speed: 1.08, amp: 0.13, phase: 3.9, spin: [0.18, -0.28, 0.15] },
];

const CitrusWheel: React.FC<{ rindColor?: string; pulpColor?: string }> = ({
  rindColor = '#EB8A14',
  pulpColor = '#FFB830',
}) => (
  <group>
    <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[0.28, 0.28, 0.055, 24]} />
      <meshStandardMaterial color={rindColor} roughness={0.45} />
    </mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.245, 0.245, 0.06, 24]} />
      <meshStandardMaterial color="#FDF6E7" roughness={0.78} />
    </mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.215, 0.215, 0.064, 24]} />
      <meshPhysicalMaterial color={pulpColor} roughness={0.2} clearcoat={0.85} />
    </mesh>
  </group>
);

const TallIcedGlass: React.FC<{
  bottomColor: string;
  midColor: string;
  topColor: string;
  strawColor?: string;
  hasWhip?: boolean;
  hasCitrusRim?: boolean;
}> = ({
  bottomColor,
  midColor,
  topColor,
  strawColor = '#C89B54',
  hasWhip = false,
  hasCitrusRim = false,
}) => {
  const icePositions: Array<[number, number, number, number]> = [
    [-0.16, 0.35, 0.1, 0.3],
    [0.18, 0.52, -0.08, -0.4],
    [-0.08, 0.72, -0.15, 0.7],
    [0.15, 0.88, 0.14, 0.2],
    [0.02, 1.02, -0.02, -0.5],
  ];

  return (
    <group position={[0, -0.45, 0]}>
      <mesh position={[0, 0.38, 0]} castShadow>
        <cylinderGeometry args={[0.64, 0.48, 2.15, 24, 1, true]} />
        <meshPhysicalMaterial
          color="#FFFFFF"
          roughness={0.08}
          metalness={0.02}
          transparent
          opacity={0.24}
          clearcoat={1}
          clearcoatRoughness={0.06}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, -0.62, 0]} castShadow>
        <cylinderGeometry args={[0.49, 0.47, 0.2, 24]} />
        <meshPhysicalMaterial
          color="#F5EFE6"
          roughness={0.12}
          transparent
          opacity={0.55}
          clearcoat={1}
        />
      </mesh>
      <mesh position={[0, 1.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.64, 0.022, 12, 32]} />
        <meshPhysicalMaterial color="#FFFFFF" roughness={0.1} transparent opacity={0.5} />
      </mesh>
      <mesh position={[0, -0.24, 0]}>
        <cylinderGeometry args={[0.51, 0.45, 0.56, 24]} />
        <meshStandardMaterial color={bottomColor} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0.38, 0]}>
        <cylinderGeometry args={[0.555, 0.51, 0.72, 24]} />
        <meshStandardMaterial color={midColor} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.96, 0]}>
        <cylinderGeometry args={[0.59, 0.555, 0.48, 24]} />
        <meshStandardMaterial color={topColor} roughness={0.34} />
      </mesh>
      {icePositions.map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[r, r * 1.4, -r * 0.6]}>
          <boxGeometry args={[0.26, 0.24, 0.26]} />
          <meshPhysicalMaterial
            color="#F2FAFF"
            roughness={0.14}
            transparent
            opacity={0.62}
            clearcoat={1}
          />
        </mesh>
      ))}
      {hasWhip && (
        <mesh position={[0, 1.24, 0]}>
          <sphereGeometry args={[0.42, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          <meshStandardMaterial color="#FBF7EF" roughness={0.55} />
        </mesh>
      )}
      {hasCitrusRim && (
        <group position={[0.58, 1.42, 0.08]} rotation={[0.35, 0.2, -0.55]}>
          <CitrusWheel />
        </group>
      )}
      <mesh position={[0.18, 0.95, 0.08]} rotation={[0.08, 0, -0.18]}>
        <cylinderGeometry args={[0.032, 0.032, 2.35, 16]} />
        <meshStandardMaterial color={strawColor} metalness={0.85} roughness={0.22} />
      </mesh>
    </group>
  );
};

export const BeverageModel: React.FC<BeverageModelProps> = ({
  activeDrinkId,
  activeIndex,
  swipeOffsetPx,
  mouseRef,
  enableShadows,
  prefersReducedMotion,
  introRevealed,
}) => {
  const { viewport } = useThree();
  const stageGroupRef = useRef<THREE.Group>(null);
  const drinkTurnRef = useRef<THREE.Group>(null);
  const orbitRefs = useRef<Array<THREE.Group | null>>([]);
  const prevIndexRef = useRef(activeIndex);
  const slideVelocityRef = useRef(0);
  const introBlendRef = useRef(introRevealed || prefersReducedMotion ? 1 : 0);

  const ceramicTex = useMemo(() => createCeramicSpeckleTexture('#F3ECE0', '#7D6046'), []);
  const darkCeramicTex = useMemo(() => createCeramicSpeckleTexture('#3E251A', '#22120B'), []);
  const latteArtTex = useMemo(() => createLatteArtTexture(), []);

  const geometries = useMemo(
    () => ({
      bean: createCoffeeBeanGeometry(),
      leaf: createBotanicalLeafGeometry(),
      strawberry: createStrawberryGeometry(),
      chocolate: createChocolateSquareGeometry(),
      whipDome: createWhippedCreamDomeGeometry(),
    }),
    []
  );

  useEffect(() => {
    return () => {
      ceramicTex.dispose();
      darkCeramicTex.dispose();
      latteArtTex.dispose();
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [ceramicTex, darkCeramicTex, latteArtTex, geometries]);

  useEffect(() => {
    if (prevIndexRef.current !== activeIndex) {
      const dir = activeIndex > prevIndexRef.current ? 1 : -1;
      slideVelocityRef.current = dir * 1.8;
      prevIndexRef.current = activeIndex;
    }
  }, [activeIndex]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = prefersReducedMotion ? 0 : state.clock.getElapsedTime();

    const targetBlend = introRevealed || prefersReducedMotion ? 1 : 0;
    introBlendRef.current = THREE.MathUtils.damp(
      introBlendRef.current,
      targetBlend,
      prefersReducedMotion ? 100 : 2.6,
      dt
    );
    const ib = introBlendRef.current; // 0 during intro, 1 when settled

    const isMobile = viewport.width < 6.2;
    const baseX = isMobile ? 0 : viewport.width * 0.17;
    const baseY = (isMobile ? -0.68 : -0.15) - (1 - ib) * 0.55;
    const baseScale = (isMobile ? 0.74 : 1.02) * (0.86 + ib * 0.14);

    const dragWorldX = THREE.MathUtils.clamp(swipeOffsetPx * 0.004, -1.4, 1.4);
    slideVelocityRef.current = THREE.MathUtils.damp(slideVelocityRef.current, 0, 7.5, dt);

    if (stageGroupRef.current) {
      stageGroupRef.current.position.x = THREE.MathUtils.damp(
        stageGroupRef.current.position.x,
        baseX + dragWorldX + slideVelocityRef.current,
        8,
        dt
      );
      stageGroupRef.current.position.y = THREE.MathUtils.damp(stageGroupRef.current.position.y, baseY, 6, dt);
      const s = THREE.MathUtils.damp(stageGroupRef.current.scale.x, baseScale, 6, dt);
      stageGroupRef.current.scale.setScalar(s);

      stageGroupRef.current.rotation.y = THREE.MathUtils.damp(
        stageGroupRef.current.rotation.y,
        mouseRef.current.x * 0.22 - (1 - ib) * 0.48,
        4.5,
        dt
      );
      stageGroupRef.current.rotation.x = THREE.MathUtils.damp(
        stageGroupRef.current.rotation.x,
        -mouseRef.current.y * 0.12,
        4.5,
        dt
      );
    }

    if (drinkTurnRef.current) {
      drinkTurnRef.current.rotation.y = THREE.MathUtils.damp(
        drinkTurnRef.current.rotation.y,
        Math.sin(t * 0.55) * 0.24 + dragWorldX * 0.35,
        5,
        dt
      );
      drinkTurnRef.current.position.y = Math.sin(t * 1.15) * 0.06;
    }

    const orbitSpread = 1 + (1 - ib) * 0.5;
    for (let i = 0; i < ORBIT_SLOTS.length; i++) {
      const slot = ORBIT_SLOTS[i];
      const node = orbitRefs.current[i];
      if (!node) continue;

      const mx = mouseRef.current.x * 0.18;
      const my = mouseRef.current.y * 0.14;
      node.position.set(
        slot.pos[0] * orbitSpread + Math.sin(t * 0.5 + slot.phase) * 0.12 + mx,
        slot.pos[1] * orbitSpread + Math.sin(t * slot.speed + slot.phase) * slot.amp + my,
        slot.pos[2] * orbitSpread + Math.cos(t * 0.45 + slot.phase) * 0.1
      );
      node.rotation.set(
        slot.rot[0] + t * slot.spin[0],
        slot.rot[1] + t * slot.spin[1],
        slot.rot[2] + t * slot.spin[2]
      );
    }
  });

  const renderIngredient = (index: number) => {
    switch (activeDrinkId) {
      case 'salted-caramel-cappuccino':
        return index % 3 === 0 ? (
          <mesh castShadow={enableShadows}>
            <boxGeometry args={[0.24, 0.24, 0.24]} />
            <meshPhysicalMaterial color="#C87523" roughness={0.18} clearcoat={0.95} />
          </mesh>
        ) : (
          <mesh geometry={geometries.bean} castShadow={enableShadows}>
            <meshStandardMaterial color="#3A2113" roughness={0.42} metalness={0.05} />
          </mesh>
        );

      case 'iced-strawberry-matcha':
        return index % 2 === 0 ? (
          <group>
            <mesh geometry={geometries.strawberry} castShadow={enableShadows}>
              <meshPhysicalMaterial color="#C9223B" roughness={0.28} clearcoat={0.65} />
            </mesh>
            <mesh position={[0, 0.22, 0]} rotation={[0.4, 0, 0]} scale={[0.5, 0.5, 0.5]} geometry={geometries.leaf}>
              <meshStandardMaterial color="#427A3B" roughness={0.5} />
            </mesh>
          </group>
        ) : (
          <mesh geometry={geometries.leaf} castShadow={enableShadows}>
            <meshStandardMaterial color="#508944" roughness={0.48} />
          </mesh>
        );

      case 'callebaut-hot-chocolate':
        return index % 3 === 0 ? (
          <mesh geometry={geometries.bean} castShadow={enableShadows}>
            <meshStandardMaterial color="#2C170D" roughness={0.4} />
          </mesh>
        ) : (
          <mesh geometry={geometries.chocolate} castShadow={enableShadows}>
            <meshPhysicalMaterial color="#3B1D12" roughness={0.24} clearcoat={0.6} clearcoatRoughness={0.25} />
          </mesh>
        );

      case 'cold-brew-tonic':
        return index % 2 === 0 ? (
          <CitrusWheel rindColor="#EA7D15" pulpColor="#FFB42E" />
        ) : (
          <mesh geometry={geometries.bean} castShadow={enableShadows}>
            <meshStandardMaterial color="#381F11" roughness={0.38} />
          </mesh>
        );

      case 'iced-mango-matcha':
        return index % 2 === 0 ? (
          <mesh castShadow={enableShadows}>
            <boxGeometry args={[0.26, 0.24, 0.22]} />
            <meshPhysicalMaterial color="#F4A51C" roughness={0.22} clearcoat={0.75} />
          </mesh>
        ) : (
          <mesh geometry={geometries.leaf} castShadow={enableShadows}>
            <meshStandardMaterial color="#4A8644" roughness={0.48} />
          </mesh>
        );
    }
  };

  return (
    <group ref={stageGroupRef}>
      <group ref={drinkTurnRef}>
        {activeDrinkId === 'salted-caramel-cappuccino' && (
          <group position={[0, -0.35, 0]}>
            <mesh position={[0, -0.45, 0]} receiveShadow>
              <cylinderGeometry args={[1.18, 0.68, 0.14, 40]} />
              <meshStandardMaterial map={ceramicTex} roughness={0.38} />
            </mesh>
            <group position={[0.78, -0.35, 0.36]} rotation={[0.04, 0.45, 0.08]}>
              <mesh>
                <cylinderGeometry args={[0.02, 0.022, 0.95, 12]} />
                <meshStandardMaterial color="#C89B54" metalness={0.88} roughness={0.2} />
              </mesh>
              <mesh position={[0, 0, -0.48]} scale={[1, 0.35, 1.4]}>
                <sphereGeometry args={[0.11, 16, 12]} />
                <meshStandardMaterial color="#C89B54" metalness={0.88} roughness={0.2} />
              </mesh>
            </group>
            <mesh position={[0, 0.12, 0]} castShadow={enableShadows}>
              <cylinderGeometry args={[0.84, 0.56, 1.06, 40]} />
              <meshStandardMaterial map={ceramicTex} roughness={0.36} />
            </mesh>
            <mesh position={[0.82, 0.14, 0]} rotation={[0, 0, -Math.PI / 2]}>
              <torusGeometry args={[0.28, 0.068, 16, 32, Math.PI]} />
              <meshStandardMaterial map={ceramicTex} roughness={0.36} />
            </mesh>
            <mesh position={[0, 0.64, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.79, 40]} />
              <meshStandardMaterial map={latteArtTex} roughness={0.58} />
            </mesh>
          </group>
        )}

        {activeDrinkId === 'iced-strawberry-matcha' && (
          <TallIcedGlass
            bottomColor="#C82D42"
            midColor="#FAF3E8"
            topColor="#568748"
            strawColor="#C89B54"
            hasWhip
          />
        )}

        {activeDrinkId === 'callebaut-hot-chocolate' && (
          <group position={[0, -0.35, 0]}>
            <mesh position={[0, -0.45, 0]} receiveShadow>
              <cylinderGeometry args={[1.15, 0.66, 0.14, 40]} />
              <meshStandardMaterial map={darkCeramicTex} roughness={0.32} />
            </mesh>
            <mesh position={[0, 0.12, 0]} castShadow={enableShadows}>
              <cylinderGeometry args={[0.8, 0.62, 1.08, 40]} />
              <meshStandardMaterial map={darkCeramicTex} roughness={0.3} />
            </mesh>
            <mesh position={[0.8, 0.14, 0]} rotation={[0, 0, -Math.PI / 2]}>
              <torusGeometry args={[0.28, 0.072, 16, 32, Math.PI]} />
              <meshStandardMaterial map={darkCeramicTex} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.65, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.75, 36]} />
              <meshPhysicalMaterial color="#3B1D12" roughness={0.14} clearcoat={1} />
            </mesh>
            <mesh geometry={geometries.whipDome} position={[0, 0.64, 0]} castShadow={enableShadows}>
              <meshStandardMaterial color="#FDF8EF" roughness={0.55} />
            </mesh>
            <mesh geometry={geometries.chocolate} position={[0.14, 1.24, 0.16]} rotation={[0.5, 0.3, 0.4]} scale={[0.7, 0.7, 0.7]}>
              <meshPhysicalMaterial color="#2C140C" roughness={0.22} clearcoat={0.7} />
            </mesh>
            <mesh geometry={geometries.chocolate} position={[-0.16, 1.15, -0.1]} rotation={[-0.4, 0.8, -0.3]} scale={[0.62, 0.62, 0.62]}>
              <meshPhysicalMaterial color="#2C140C" roughness={0.22} clearcoat={0.7} />
            </mesh>
          </group>
        )}

        {activeDrinkId === 'cold-brew-tonic' && (
          <TallIcedGlass
            bottomColor="#D6923D"
            midColor="#7F3F16"
            topColor="#2D1609"
            strawColor="#2D241E"
            hasCitrusRim
          />
        )}

        {activeDrinkId === 'iced-mango-matcha' && (
          <TallIcedGlass
            bottomColor="#F4A41C"
            midColor="#FBF3E4"
            topColor="#518445"
            strawColor="#C89B54"
          />
        )}
      </group>

      <group>
        {ORBIT_SLOTS.map((slot, idx) => (
          <group
            key={slot.id}
            ref={(el) => {
              orbitRefs.current[idx] = el;
            }}
            position={slot.pos}
            rotation={slot.rot}
            scale={slot.scale}
          >
            {renderIngredient(idx)}
          </group>
        ))}
      </group>
    </group>
  );
};
