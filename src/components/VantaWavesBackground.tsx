import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export interface VantaWavesConfig {
  color?: number;
  shininess?: number;
  waveHeight?: number;
  waveSpeed?: number;
  zoom?: number;
  mouseControls?: boolean;
  touchControls?: boolean;
  gyroControls?: boolean;
  minHeight?: number;
  minWidth?: number;
  scale?: number;
  scaleMobile?: number;
  backgroundAlpha?: number;
  paused?: boolean;
}

const DEFAULT_CONFIG: Required<Omit<VantaWavesConfig, 'paused'>> = {
  color: 0x2d241d,
  shininess: 19.0,
  waveHeight: 10.5,
  waveSpeed: 0.75,
  zoom: 0.8565450643776824,
  mouseControls: true,
  touchControls: true,
  gyroControls: false,
  minHeight: 200.0,
  minWidth: 200.0,
  scale: 1.0,
  scaleMobile: 1.0,
  backgroundAlpha: 1,
};

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl =
      probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

// Deterministic hash for organic Vanta-style vertex facet jitter
function seededHash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function VantaWavesBackground({ paused = false, ...props }: VantaWavesConfig) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  const pausedRef = useRef<boolean>(paused);
  const resumeLoopRef = useRef<(() => void) | null>(null);
  const pauseLoopRef = useRef<(() => void) | null>(null);

  const configRef = useRef<Required<Omit<VantaWavesConfig, 'paused'>>>({
    ...DEFAULT_CONFIG,
    ...props,
  });
  configRef.current = { ...DEFAULT_CONFIG, ...props };

  useEffect(() => {
    pausedRef.current = paused;
    if (paused) {
      pauseLoopRef.current?.();
    } else {
      resumeLoopRef.current?.();
    }
  }, [paused]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const cfg = configRef.current;
    const isSoftwareGl = detectSoftwareWebGL();
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: cfg.backgroundAlpha < 1,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const isMobile = window.innerWidth < 768;
    const dprCap = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    const scaleFactor = isMobile ? cfg.scaleMobile : cfg.scale;
    renderer.setPixelRatio(Math.max(1, dprCap / Math.max(scaleFactor, 0.5)));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const getSize = () => ({
      width: Math.max(container.clientWidth || window.innerWidth, cfg.minWidth),
      height: Math.max(
        container.clientHeight || window.innerHeight,
        cfg.minHeight
      ),
    });

    const initialSize = getSize();
    renderer.setSize(initialSize.width, initialSize.height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex = cfg.color;
    scene.background = new THREE.Color(0x16110d);

    const camera = new THREE.PerspectiveCamera(
      35,
      initialSize.width / initialSize.height,
      10,
      10000
    );

    const baseCamY = 140 / cfg.zoom;
    const baseCamZ = 280 / cfg.zoom;
    camera.position.set(0, baseCamY, baseCamZ);
    camera.lookAt(0, -24, -80);

    // Authentic Vanta Waves 3-light studio rig for #2d241d + shininess: 19 satin crests
    const ambient = new THREE.AmbientLight(0xffffff, 1.35);
    scene.add(ambient);

    const keyLight = new THREE.PointLight(0xfff1dc, 5.5, 1800, 0.45);
    keyLight.position.set(-140, 260, 180);
    scene.add(keyLight);

    const fillDir = new THREE.DirectionalLight(0xffdfba, 2.2);
    fillDir.position.set(160, 220, 140);
    scene.add(fillDir);

    const rimLight = new THREE.PointLight(0xdab78b, 4.2, 2000, 0.5);
    rimLight.position.set(220, 190, -240);
    scene.add(rimLight);

    // Low-poly organic Vanta Waves plane geometry filling the full viewport
    const segmentsX = 48;
    const segmentsZ = 48;
    const planeWidth = 1600;
    const planeDepth = 1600;
    const geometry = new THREE.PlaneGeometry(
      planeWidth,
      planeDepth,
      segmentsX,
      segmentsZ
    );
    geometry.rotateX(-Math.PI / 2);

    const posAttr = geometry.attributes.position as THREE.BufferAttribute;
    const vertexCount = posAttr.count;
    const baseX = new Float32Array(vertexCount);
    const baseZ = new Float32Array(vertexCount);
    const phases = new Float32Array(vertexCount);
    const speeds = new Float32Array(vertexCount);

    const cellW = planeWidth / segmentsX;
    const cellD = planeDepth / segmentsZ;

    for (let i = 0; i < vertexCount; i += 1) {
      const jitterX = (seededHash(i * 3 + 1) - 0.5) * cellW * 0.55;
      const jitterZ = (seededHash(i * 3 + 2) - 0.5) * cellD * 0.55;
      const x = posAttr.getX(i) + jitterX;
      const z = posAttr.getZ(i) + jitterZ;
      posAttr.setX(i, x);
      posAttr.setZ(i, z);
      baseX[i] = x;
      baseZ[i] = z;
      phases[i] = seededHash(i * 3 + 3) * Math.PI * 2;
      speeds[i] = 0.7 + seededHash(i * 5 + 7) * 0.6;
    }

    const material = new THREE.MeshPhongMaterial({
      color: new THREE.Color(bgHex),
      specular: new THREE.Color(0x9a7b58),
      shininess: cfg.shininess,
      flatShading: true,
      side: THREE.DoubleSide,
    });

    const waveMesh = new THREE.Mesh(geometry, material);
    scene.add(waveMesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Pointer / touch normalized targets for damped camera parallax
    let targetPointerX = 0;
    let targetPointerY = 0;
    let currentCamX = 0;
    let currentCamY = baseCamY;
    const lookTarget = new THREE.Vector3(0, -24, -80);

    const handleMouseMove = (e: MouseEvent) => {
      if (!cfg.mouseControls) return;
      targetPointerX = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      targetPointerY = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!cfg.touchControls || e.touches.length === 0) return;
      const t = e.touches[0];
      targetPointerX = (t.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      targetPointerY = (t.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    };

    if (cfg.mouseControls) {
      window.addEventListener('mousemove', handleMouseMove, { passive: true });
    }
    if (cfg.touchControls) {
      window.addEventListener('touchmove', handleTouchMove, { passive: true });
    }

    const handleResize = () => {
      const { width, height } = getSize();
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    window.addEventListener('resize', handleResize);

    const updateWaves = (elapsedSec: number) => {
      const t = elapsedSec * cfg.waveSpeed;
      const amp = cfg.waveHeight;

      for (let i = 0; i < vertexCount; i += 1) {
        const bx = baseX[i];
        const bz = baseZ[i];
        const swell1 = Math.sin(bx * 0.011 + t * 0.95 + phases[i] * 0.2);
        const swell2 = Math.cos(bz * 0.012 - t * 0.78 + bx * 0.004);
        const ripple = Math.sin(t * 1.45 * speeds[i] + phases[i]) * 0.52;
        const y = (swell1 * 1.15 + swell2 * 0.95 + ripple) * amp;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
      geometry.computeVertexNormals();
    };

    let disposed = false;
    let frameId = 0;
    let running = false;
    let elapsedTotal = 0.5;
    let lastTimeMs = performance.now();

    const afterDraw = (cb: () => void) => {
      if (disposed || pausedRef.current) {
        running = false;
        return;
      }
      const gl = renderer.getContext();
      if ('fenceSync' in gl && typeof gl.fenceSync === 'function') {
        const gl2 = gl as WebGL2RenderingContext;
        const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl2.flush();
        const poll = () => {
          if (disposed || pausedRef.current) {
            if (sync) gl2.deleteSync(sync);
            running = false;
            return;
          }
          const state = sync && gl2.getSyncParameter(sync, gl2.SYNC_STATUS);
          if (state === gl2.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl2.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 90);
      }
    };

    // Initial render
    updateWaves(elapsedTotal);
    renderer.render(scene, camera);
    setReady(true);

    const tick = () => {
      if (disposed || pausedRef.current) {
        running = false;
        return;
      }
      const nowMs = performance.now();
      const delta = Math.min((nowMs - lastTimeMs) / 1000, 0.1);
      lastTimeMs = nowMs;
      elapsedTotal += delta;

      updateWaves(elapsedTotal);

      const desiredX = targetPointerX * 48;
      const desiredY = baseCamY - targetPointerY * 22;
      currentCamX = THREE.MathUtils.damp(currentCamX, desiredX, 3.2, delta);
      currentCamY = THREE.MathUtils.damp(currentCamY, desiredY, 3.2, delta);

      camera.position.set(currentCamX, currentCamY, baseCamZ);
      camera.lookAt(lookTarget);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const startLoop = () => {
      if (disposed || running || prefersReducedMotion || pausedRef.current) return;
      running = true;
      lastTimeMs = performance.now();
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      running = false;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
    };

    resumeLoopRef.current = startLoop;
    pauseLoopRef.current = stopLoop;

    if (!pausedRef.current) {
      startLoop();
    }

    return () => {
      disposed = true;
      stopLoop();
      resumeLoopRef.current = null;
      pauseLoopRef.current = null;
      window.removeEventListener('resize', handleResize);
      if (cfg.mouseControls) {
        window.removeEventListener('mousemove', handleMouseMove);
      }
      if (cfg.touchControls) {
        window.removeEventListener('touchmove', handleTouchMove);
      }
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="vanta-waves-bg"
      data-ready={ready ? 'true' : 'false'}
      data-mode={paused ? 'paused' : 'on'}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#120E0B]"
    />
  );
}
