import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { HeroBeverageId } from '../data/menuData';
import { BeverageModel } from '../models/BeverageModel';
import { getDeviceRenderProfile } from '../utils/devicePerformance';
import { SceneErrorBoundary } from '../components/SceneErrorBoundary';

export interface BeverageSceneProps {
  activeDrinkId: HeroBeverageId;
  activeIndex: number;
  swipeOffsetPx: number;
  introRevealed: boolean;
  paused?: boolean;
  onSceneReady?: () => void;
}

const IntroCameraRig: React.FC<{
  introRevealed: boolean;
  prefersReducedMotion: boolean;
}> = ({ introRevealed, prefersReducedMotion }) => {
  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.05);
    const targetZ = introRevealed || prefersReducedMotion ? 5.5 : 7.35;
    const targetY = introRevealed || prefersReducedMotion ? 0.25 : 0.72;

    if (prefersReducedMotion) {
      camera.position.z = 5.5;
      camera.position.y = 0.25;
      return;
    }

    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 2.8, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, 2.8, dt);
    camera.lookAt(0, 0, 0);
  });

  return null;
};

export const BeverageScene: React.FC<BeverageSceneProps> = ({
  activeDrinkId,
  activeIndex,
  swipeOffsetPx,
  introRevealed,
  paused = false,
  onSceneReady,
}) => {
  const profile = useMemo(() => getDeviceRenderProfile(), []);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const cleanupGlListenersRef = useRef<(() => void) | null>(null);

  const [contextLost, setContextLost] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [tabVisible, setTabVisible] = useState(() =>
    typeof document === 'undefined' ? true : !document.hidden
  );

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.02 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      mouseRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouseRef.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  useEffect(() => {
    if (profile.isSoftwareGl) {
      onSceneReady?.();
    }
  }, [profile.isSoftwareGl, onSceneReady]);

  useEffect(() => {
    return () => {
      cleanupGlListenersRef.current?.();
      cleanupGlListenersRef.current = null;
    };
  }, []);

  if (contextLost) {
    return null;
  }

  const shouldRender = isVisible && tabVisible && !paused;
  const shadowSize = profile.isAndroid || profile.isMobileViewport ? 512 : 1024;

  return (
    <SceneErrorBoundary onError={onSceneReady}>
      <div
        ref={wrapperRef}
        className="pointer-events-none absolute inset-0 z-10 h-full w-full"
        aria-hidden="true"
      >
        <Canvas
          frameloop={shouldRender ? 'always' : 'never'}
          dpr={profile.dpr}
          shadows={profile.enableShadows}
          camera={{
            position: [
              0,
              profile.prefersReducedMotion ? 0.25 : 0.72,
              profile.prefersReducedMotion ? 5.5 : 7.35,
            ],
            fov: 37,
            near: 0.1,
            far: 40,
          }}
          gl={{
            alpha: true,
            antialias: profile.enableAntialias,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
          onCreated={({ gl }) => {
            onSceneReady?.();
            cleanupGlListenersRef.current?.();
            const handleLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            const handleRestored = () => {
              setContextLost(false);
            };
            gl.domElement.addEventListener('webglcontextlost', handleLost);
            gl.domElement.addEventListener('webglcontextrestored', handleRestored);
            cleanupGlListenersRef.current = () => {
              gl.domElement.removeEventListener('webglcontextlost', handleLost);
              gl.domElement.removeEventListener('webglcontextrestored', handleRestored);
            };
          }}
        >
          <IntroCameraRig
            introRevealed={introRevealed}
            prefersReducedMotion={profile.prefersReducedMotion}
          />

          <hemisphereLight args={['#FFFDF8', '#8F6A47', 0.72]} />
          <directionalLight
            position={[4.5, 6, 5]}
            intensity={1.9}
            color="#FFF5E2"
            castShadow={profile.enableShadows}
            shadow-mapSize-width={shadowSize}
            shadow-mapSize-height={shadowSize}
            shadow-camera-left={-3.5}
            shadow-camera-right={3.5}
            shadow-camera-top={3.5}
            shadow-camera-bottom={-3.5}
            shadow-bias={-0.0004}
            shadow-normalBias={0.02}
          />
          <directionalLight position={[-4.5, 2.5, -3.5]} intensity={1.05} color="#F2E4CE" />
          <pointLight position={[0, -2.5, 3]} intensity={0.6} color="#FFE9C7" />

          <Environment resolution={128}>
            <Lightformer form="rect" intensity={2.1} color="#FFF8EB" scale={[6, 6, 1]} position={[4, 4, 4]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={1.3} color="#EADAC5" scale={[5, 4, 1]} position={[-5, 2, -2]} target={[0, 0, 0]} />
            <Lightformer form="ring" intensity={1.1} color="#FFFFFF" scale={4} position={[0, 6, 0]} rotation={[Math.PI / 2, 0, 0]} />
          </Environment>

          <BeverageModel
            activeDrinkId={activeDrinkId}
            activeIndex={activeIndex}
            swipeOffsetPx={swipeOffsetPx}
            mouseRef={mouseRef}
            enableShadows={profile.enableShadows}
            prefersReducedMotion={profile.prefersReducedMotion}
            introRevealed={introRevealed}
          />

          <Sparkles
            count={profile.particleCount}
            scale={[4.8, 4.4, 3.2]}
            size={2.1}
            speed={profile.prefersReducedMotion ? 0 : 0.3}
            opacity={0.45}
            color="#FFF5DF"
          />

          {profile.enableShadows && (
            <ContactShadows
              position={[0, -1.65, 0]}
              opacity={0.26}
              scale={6.5}
              blur={2.5}
              far={4}
              resolution={profile.isAndroid || profile.isMobileViewport ? 128 : 256}
              color="#24150C"
            />
          )}
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
};
