export interface DeviceRenderProfile {
  isAndroid: boolean;
  isMobileViewport: boolean;
  isSoftwareGl: boolean;
  prefersReducedMotion: boolean;
  dpr: [number, number];
  enableShadows: boolean;
  enableAntialias: boolean;
  particleCount: number;
}

/**
 * Detects software WebGL renderers (SwiftShader, llvmpipe, WARP)
 * to keep frame pacing smooth across headless or constrained GPUs.
 */
export function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

/**
 * Computes an Android-mobile-first rendering profile so 3D scenes stay fluid at 60fps.
 */
export function getDeviceRenderProfile(): DeviceRenderProfile {
  if (typeof window === 'undefined') {
    return {
      isAndroid: false,
      isMobileViewport: false,
      isSoftwareGl: false,
      prefersReducedMotion: false,
      dpr: [1, 2],
      enableShadows: true,
      enableAntialias: true,
      particleCount: 28,
    };
  }

  const ua = navigator.userAgent || '';
  const isAndroid = /Android/i.test(ua);
  const isMobileViewport = window.innerWidth < 768;
  const isSoftwareGl = detectSoftwareWebGL();
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Cap DPR to 1.5 on Android/mobile devices to prevent GPU thermal throttling & fill-rate drops
  const dpr: [number, number] = isSoftwareGl
    ? [1, 1]
    : isAndroid || isMobileViewport
      ? [1, 1.5]
      : [1, 2];

  return {
    isAndroid,
    isMobileViewport,
    isSoftwareGl,
    prefersReducedMotion,
    dpr,
    enableShadows: !isSoftwareGl,
    enableAntialias: !isSoftwareGl,
    particleCount: isSoftwareGl ? 12 : isAndroid || isMobileViewport ? 18 : 30,
  };
}
