import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { CulinaryAmbientModel } from '../models/CulinaryAmbientModel';
import { getDeviceRenderProfile } from '../utils/devicePerformance';
import { SceneErrorBoundary } from '../components/SceneErrorBoundary';

export interface AmbientCulinarySceneProps {
  paused?: boolean;
}

const CAMERA_LOOK_TARGET = new THREE.Vector3();

/**
 * Scroll-driven 3D camera rig that glides through depth across page chapters
 * (Kitchen -> Full Menu -> Archival Print Boards) using dampened interpolation.
 */
const AmbientCameraRig: React.FC<{
  scrollProgressRef: React.MutableRefObject<number>;
  mouseRef: React.MutableRefObject<{ x: number; y: number }>;
  prefersReducedMotion: boolean;
}> = ({ scrollProgressRef, mouseRef, prefersReducedMotion }) => {
  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.05);
    const p = scrollProgressRef.current;

    if (prefersReducedMotion) {
      camera.position.set(0, 0, 6.2);
      camera.lookAt(0, 0, 0);
      return;
    }

    // Real 3D camera dolly path: pulls in gently through Kitchen, widens for Menu, sweeps subtly for Print Sheets
    const depthWave = Math.sin(p * Math.PI * 1.65);
    const targetZ = 6.6 - p * 1.15 - depthWave * 0.45;
    const targetX = Math.sin(p * Math.PI * 2.0) * 0.55 + mouseRef.current.x * 0.24;
    const targetY = (0.5 - p) * 0.95 + mouseRef.current.y * 0.16;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetX, 2.8, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, 2.8, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 2.6, dt);

    CAMERA_LOOK_TARGET.set(
      THREE.MathUtils.damp(CAMERA_LOOK_TARGET.x, mouseRef.current.x * 0.12 - targetX * 0.18, 3.0, dt),
      THREE.MathUtils.damp(CAMERA_LOOK_TARGET.y, (0.5 - p) * 0.25 + mouseRef.current.y * 0.08, 3.0, dt),
      -0.35
    );
    camera.lookAt(CAMERA_LOOK_TARGET);
  });

  return null;
};

/**
 * Persistent scroll-driven 3D stage layered behind post-hero culinary and menu sections,
 * extending tactile Three.js depth across the page while pausing when off-hero, hidden,
 * or covered by modals to conserve mobile battery and GPU.
 */
export const AmbientCulinaryScene: React.FC<AmbientCulinarySceneProps> = ({
  paused = false,
}) => {
  const profile = useMemo(() => getDeviceRenderProfile(), []);
  const scrollProgressRef = useRef(0);
  const mouseRef = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const cleanupGlListenersRef = useRef<(() => void) | null>(null);

  const [contextLost, setContextLost] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [tabVisible, setTabVisible] = useState(() =>
    typeof document === 'undefined' ? true : !document.hidden
  );

  useEffect(() => {
    const updateScroll = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const y = window.scrollY;
      scrollProgressRef.current = THREE.MathUtils.clamp(y / maxScroll, 0, 1);

      const heroEnd = window.innerHeight * 0.72;
      const fade = THREE.MathUtils.clamp((y - heroEnd * 0.55) / (heroEnd * 0.65), 0, 1);
      if (containerRef.current) {
        containerRef.current.style.opacity = String(fade * 0.46);
      }
      setIsActive(fade > 0.01);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      mouseRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouseRef.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    const onVisibility = () => setTabVisible(!document.hidden);

    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibility);
      cleanupGlListenersRef.current?.();
      cleanupGlListenersRef.current = null;
    };
  }, []);

  if (contextLost || profile.isSoftwareGl || profile.prefersReducedMotion) {
    return null;
  }

  const shouldRender = isActive && tabVisible && !paused;

  return (
    <SceneErrorBoundary>
      <div
        ref={containerRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[5] h-full w-full opacity-0 transition-opacity duration-500"
      >
        <Canvas
          frameloop={shouldRender ? 'always' : 'never'}
          dpr={profile.dpr}
          camera={{ position: [0, 0.35, 6.6], fov: 38, near: 0.1, far: 30 }}
          gl={{
            alpha: true,
            antialias: profile.enableAntialias,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.04,
          }}
          onCreated={({ gl }) => {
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
          <AmbientCameraRig
            scrollProgressRef={scrollProgressRef}
            mouseRef={mouseRef}
            prefersReducedMotion={profile.prefersReducedMotion}
          />

          <hemisphereLight args={['#FFFDF8', '#A68868', 0.92]} />
          <directionalLight position={[4, 5, 4]} intensity={1.22} color="#FFF3DE" />
          <directionalLight position={[-4.5, -1.8, 2.2]} intensity={0.68} color="#DCE6F2" />

          <CulinaryAmbientModel
            scrollProgressRef={scrollProgressRef}
            mouseRef={mouseRef}
            prefersReducedMotion={profile.prefersReducedMotion}
            isMobileViewport={profile.isMobileViewport}
          />

          <Sparkles
            count={profile.isMobileViewport ? 6 : 12}
            scale={[10.5, 7.5, 3.6]}
            size={1.3}
            speed={0.16}
            opacity={0.13}
            color="#C89B54"
          />
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
};
