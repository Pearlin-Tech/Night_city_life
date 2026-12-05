import * as THREE from "three";
import {
  createNightSkyMaterial,
  createSkylineTowerMaterial,
} from "../city/cityShaders";
import { buildCozyStudioInterior } from "./roomInteriorBuilder";

export type RoomSceneOptions = {
  onReady?: () => void;
  onContextLost?: () => void;
};

export type RoomSceneHandle = {
  setProgress: (progress: number) => void;
  setActive: (active: boolean) => void;
  dispose: () => void;
};

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Tailored animated GLSL night river outside the apartment's +X picture window (0 MB VRAM),
 * with wave surface normals & glittering bridge/skyscraper light reflections aligned along +X.
 */
function createWindowRiverMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float wave(vec2 p, float t) {
        float h = 0.0;
        h += noise(vec2(p.x * 0.75 - t * 0.09, p.y * 0.30 + t * 0.14)) * 0.55;
        h += noise(vec2(p.x * 1.55 + t * 0.12, p.y * 0.65 - t * 0.11)) * 0.30;
        h += noise(vec2(p.x * 3.10 - t * 0.18, p.y * 1.35 + t * 0.22)) * 0.15;
        return h;
      }

      void main() {
        vec2 uv = vWorldPos.xz * 0.5;
        float eps = 0.14;
        float hC = wave(uv, uTime);
        float hX = wave(uv + vec2(eps, 0.0), uTime);
        float hZ = wave(uv + vec2(0.0, eps), uTime);

        vec3 N = normalize(vec3((hC - hX) * 2.0, 1.0, (hC - hZ) * 2.0));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);

        vec3 deepWater = vec3(0.015, 0.036, 0.075);
        vec3 skyReflect = vec3(0.10, 0.175, 0.31);
        vec3 col = mix(deepWater, skyReflect, clamp(fresnel * 0.82, 0.1, 0.78));

        float x = vWorldPos.x;
        float z = vWorldPos.z;
        float tilt = N.z * 7.5 + N.x * 4.5;

        float c1 = exp(-pow((z + 36.0 + tilt) * 0.09, 2.0));
        float c2 = exp(-pow((z + 8.0 + tilt) * 0.085, 2.0));
        float c3 = exp(-pow((z - 22.0 + tilt) * 0.085, 2.0));
        float shimmer = smoothstep(0.14, 0.62, max(-N.x, 0.0) * 1.35 + (hC - 0.42));

        col += vec3(1.0, 0.72, 0.38) * (c1 * 0.36 + c3 * 0.32) * shimmer;
        col += vec3(0.56, 0.78, 1.0) * (c2 * 0.34) * shimmer;

        float bridgeGlow = exp(-pow((x - 62.0) * 0.09, 2.0));
        col += vec3(1.0, 0.74, 0.40) * bridgeGlow * (0.14 + 0.38 * shimmer);

        float fogAmt = 1.0 - exp(-pow(max(0.0, (x - 32.0) * 0.0042), 2.0));
        col = mix(col, vec3(0.045, 0.085, 0.165), clamp(fogAmt * 0.72, 0.0, 0.68));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

type CameraKeyframe = {
  t: number;
  pos: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
};

const ROOM_CAMERA_PATH: CameraKeyframe[] = [
  {
    t: 0.0,
    pos: new THREE.Vector3(0.2, 1.56, 5.15),
    target: new THREE.Vector3(-0.05, 1.28, -1.8),
    fov: 46,
  },
  {
    t: 0.2,
    pos: new THREE.Vector3(0.18, 1.58, 3.55),
    target: new THREE.Vector3(-0.1, 1.26, -1.9),
    fov: 48,
  },
  {
    t: 0.48,
    pos: new THREE.Vector3(-0.18, 1.64, 2.32),
    target: new THREE.Vector3(0.18, 1.24, -1.95),
    fov: 50,
  },
  {
    t: 0.76,
    pos: new THREE.Vector3(0.16, 1.48, 1.56),
    target: new THREE.Vector3(1.15, 1.18, -1.35),
    fov: 46,
  },
  {
    t: 1.0,
    pos: new THREE.Vector3(0.32, 1.44, 1.08),
    target: new THREE.Vector3(1.55, 1.12, -1.12),
    fov: 46,
  },
];

function evaluateRoomCamera(
  progress: number,
  outPos: THREE.Vector3,
  outTarget: THREE.Vector3,
): number {
  const p = clamp01(progress);
  for (let i = 0; i < ROOM_CAMERA_PATH.length - 1; i++) {
    const a = ROOM_CAMERA_PATH[i];
    const b = ROOM_CAMERA_PATH[i + 1];
    if (p <= b.t || i === ROOM_CAMERA_PATH.length - 2) {
      const span = Math.max(0.0001, b.t - a.t);
      const local = smoothstep(0, 1, (p - a.t) / span);
      outPos.lerpVectors(a.pos, b.pos, local);
      outTarget.lerpVectors(a.target, b.target, local);
      return a.fov + (b.fov - a.fov) * local;
    }
  }
  const last = ROOM_CAMERA_PATH[ROOM_CAMERA_PATH.length - 1];
  outPos.copy(last.pos);
  outTarget.copy(last.target);
  return last.fov;
}

export function mountRoomPreviewScene(
  container: HTMLElement,
  options: RoomSceneOptions = {},
): RoomSceneHandle | null {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
  } catch {
    return null;
  }

  const isLowMemory =
    typeof navigator !== "undefined" &&
    "deviceMemory" in navigator &&
    typeof (navigator as Navigator & { deviceMemory?: number }).deviceMemory ===
      "number" &&
    ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4;

  const initialW = Math.max(container.clientWidth, 1);
  const initialH = Math.max(container.clientHeight, 1);

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, isLowMemory ? 1.25 : 1.5),
  );
  renderer.setSize(initialW, initialH, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060b16);
  scene.fog = new THREE.FogExp2(0x091324, 0.0022);

  const camera = new THREE.PerspectiveCamera(46, initialW / initialH, 0.1, 280);
  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

  // Exterior ambient sky + cool blue moonlight shafts through right window
  const hemiLight = new THREE.HemisphereLight(0x88aae0, 0x45362c, 1.35);
  scene.add(hemiLight);

  const moonCityLight = new THREE.DirectionalLight(0x8bb6ed, 1.35);
  moonCityLight.position.set(16, 7.5, -1.8);
  moonCityLight.castShadow = true;
  moonCityLight.shadow.mapSize.set(1024, 1024);
  moonCityLight.shadow.camera.near = 2;
  moonCityLight.shadow.camera.far = 30;
  moonCityLight.shadow.camera.left = -6;
  moonCityLight.shadow.camera.right = 6;
  moonCityLight.shadow.camera.top = 5;
  moonCityLight.shadow.camera.bottom = -4;
  moonCityLight.shadow.bias = -0.0005;
  scene.add(moonCityLight);

  // Exterior resolution-independent city skyline + live animated river (+X vista)
  const exteriorGroup = new THREE.Group();

  const skyMat = track(createNightSkyMaterial());
  const skyDome = new THREE.Mesh(
    track(new THREE.PlaneGeometry(320, 175)),
    skyMat,
  );
  skyDome.rotation.y = -Math.PI * 0.5;
  skyDome.position.set(175, 42, -14);
  exteriorGroup.add(skyDome);

  const windowRiverMat = track(createWindowRiverMaterial());
  const riverPlane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(165, 260)),
    windowRiverMat,
  );
  riverPlane.rotation.x = -Math.PI * 0.5;
  riverPlane.position.set(92, -16, -12);
  exteriorGroup.add(riverPlane);

  const bridgeSteelMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1c283d, roughness: 0.6 }),
  );
  const bridgeBeadMat = track(new THREE.MeshBasicMaterial({ color: 0xf4c375 }));
  const bridgeDeck = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.6, 0.8, 128)),
    bridgeSteelMat,
  );
  bridgeDeck.position.set(62, -11.5, -16);
  exteriorGroup.add(bridgeDeck);

  const unitBoxGeo = track(new THREE.BoxGeometry(1, 1, 1));
  for (const bz of [-42, 10]) {
    const tower = new THREE.Mesh(unitBoxGeo, bridgeSteelMat);
    tower.scale.set(1.6, 20, 2.2);
    tower.position.set(62, -7.2, bz);
    exteriorGroup.add(tower);
  }
  const bridgeCable = new THREE.CatmullRomCurve3([
    new THREE.Vector3(62, 2.2, -42),
    new THREE.Vector3(62, -8.8, -16),
    new THREE.Vector3(62, 2.2, 10),
  ]);
  exteriorGroup.add(
    new THREE.Mesh(
      track(new THREE.TubeGeometry(bridgeCable, 20, 0.16, 6, false)),
      bridgeSteelMat,
    ),
  );
  const beadGeo = track(new THREE.BoxGeometry(0.28, 0.24, 0.34));
  for (let i = 0; i < 22; i++) {
    const bead = new THREE.Mesh(beadGeo, bridgeBeadMat);
    bead.position.set(61.0, -10.8, -68 + i * 5.2);
    exteriorGroup.add(bead);
  }

  const skylineGlassA = track(
    createSkylineTowerMaterial({
      seed: 19.2,
      baseColor: [0.08, 0.12, 0.19],
      colsPerUnit: 0.55,
      rowsPerUnit: 0.32,
      litRatio: 0.34,
      warmBias: 0.64,
    }),
  );
  const skylineGlassB = track(
    createSkylineTowerMaterial({
      seed: 44.7,
      baseColor: [0.06, 0.095, 0.165],
      colsPerUnit: 0.64,
      rowsPerUnit: 0.35,
      litRatio: 0.28,
      warmBias: 0.45,
    }),
  );
  const skylineStone = track(
    createSkylineTowerMaterial({
      seed: 73.1,
      baseColor: [0.15, 0.16, 0.2],
      colsPerUnit: 0.45,
      rowsPerUnit: 0.28,
      litRatio: 0.26,
      warmBias: 0.76,
    }),
  );
  const crownGlowMat = track(new THREE.MeshBasicMaterial({ color: 0xeec47b }));
  const spireGeo = track(new THREE.CylinderGeometry(0.08, 0.28, 12, 6));

  const windowTowers = [
    { x: 112, z: -72, w: 18, h: 58, d: 18, mat: skylineGlassB },
    { x: 118, z: -50, w: 18, h: 74, d: 18, mat: skylineStone, spire: true },
    { x: 114, z: -28, w: 20, h: 66, d: 20, mat: skylineGlassA },
    { x: 122, z: -6, w: 20, h: 86, d: 18, mat: skylineStone, spire: true },
    { x: 112, z: 16, w: 18, h: 62, d: 18, mat: skylineGlassB },
    { x: 118, z: 38, w: 20, h: 72, d: 20, mat: skylineGlassA },
    { x: 138, z: -38, w: 22, h: 94, d: 22, mat: skylineGlassA, spire: true },
    { x: 140, z: 4, w: 22, h: 98, d: 20, mat: skylineGlassB, spire: true },
    { x: 136, z: 28, w: 20, h: 78, d: 20, mat: skylineStone },
  ];
  for (const tw of windowTowers) {
    const tower = new THREE.Mesh(unitBoxGeo, tw.mat);
    tower.scale.set(tw.w, tw.h, tw.d);
    tower.position.set(tw.x, -16 + tw.h * 0.5, tw.z);
    exteriorGroup.add(tower);
    if (tw.spire) {
      const cap = new THREE.Mesh(unitBoxGeo, crownGlowMat);
      cap.scale.set(tw.w * 0.65, 0.7, tw.d * 0.65);
      cap.position.set(tw.x, -16 + tw.h + 0.35, tw.z);
      exteriorGroup.add(cap);

      const sp = new THREE.Mesh(spireGeo, crownGlowMat);
      sp.position.set(tw.x, -16 + tw.h + 6.4, tw.z);
      exteriorGroup.add(sp);
    }
  }
  scene.add(exteriorGroup);

  // Mount shared cozy bedroom/workspace interior
  const interior = buildCozyStudioInterior(track, {
    maxAnisotropy: maxAniso,
    includeFrontFacadeWall: true,
    enableDeskShadow: true,
  });
  scene.add(interior.group);

  const canUsePointerParallax =
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let pointerTargetX = 0;
  let pointerTargetY = 0;
  let pointerCurrentX = 0;
  let pointerCurrentY = 0;

  const onPointerMove = (e: PointerEvent) => {
    if (!canUsePointerParallax || e.pointerType !== "mouse") return;
    const rect = container.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerTargetX = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
    pointerTargetY = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));
  };
  const onPointerLeave = () => {
    pointerTargetX = 0;
    pointerTargetY = 0;
  };
  if (canUsePointerParallax) {
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("blur", onPointerLeave);
  }

  let isDisposed = false;
  let active = true;
  let rafId = 0;
  let progress = 0;
  let smoothedProgress = 0;
  let aspect = initialW / initialH;

  const camPos = new THREE.Vector3();
  const camTarget = new THREE.Vector3();

  const renderFrame = (timeMs: number) => {
    const sec = timeMs * 0.001;
    skyMat.uniforms.uTime.value = sec;
    windowRiverMat.uniforms.uTime.value = sec;

    smoothedProgress += (progress - smoothedProgress) * 0.28;
    const t = clamp01(smoothedProgress);

    pointerCurrentX += (pointerTargetX - pointerCurrentX) * 0.05;
    pointerCurrentY += (pointerTargetY - pointerCurrentY) * 0.05;

    let fov = evaluateRoomCamera(t, camPos, camTarget);
    if (aspect < 0.72) {
      fov += 15;
      camPos.z += 0.75;
      camPos.x -= 0.15;
      camTarget.x += t * 0.45;
    }

    if (Math.abs(camera.fov - fov) > 0.04) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    const pxScale = canUsePointerParallax ? 0.14 : 0;
    camera.position.set(
      camPos.x + pointerCurrentX * pxScale,
      camPos.y - pointerCurrentY * (pxScale * 0.35),
      camPos.z,
    );
    camera.lookAt(
      camTarget.x + (canUsePointerParallax ? pointerCurrentX * 0.12 : 0),
      camTarget.y - (canUsePointerParallax ? pointerCurrentY * 0.06 : 0),
      camTarget.z,
    );

    interior.update(sec);
    renderer.render(scene, camera);
  };

  const tick = (now: number) => {
    if (isDisposed || !active) {
      rafId = 0;
      return;
    }
    renderFrame(now);
    rafId = window.requestAnimationFrame(tick);
  };

  const handleResize = () => {
    if (isDisposed) return;
    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);
    aspect = w / h;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    renderFrame(performance.now());
  };

  const onContextLost = (ev: Event) => {
    ev.preventDefault();
    isDisposed = true;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    options.onContextLost?.();
  };

  renderer.domElement.addEventListener("webglcontextlost", onContextLost);
  window.addEventListener("resize", handleResize);

  handleResize();
  rafId = window.requestAnimationFrame((now) => {
    if (isDisposed) return;
    renderFrame(now);
    options.onReady?.();
    tick(now);
  });

  return {
    setProgress: (p: number) => {
      progress = clamp01(p);
    },
    setActive: (nextActive: boolean) => {
      active = nextActive;
      if (active && !rafId && !isDisposed) {
        rafId = window.requestAnimationFrame(tick);
      } else if (!active && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    },
    dispose: () => {
      isDisposed = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      window.removeEventListener("resize", handleResize);
      if (canUsePointerParallax) {
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("blur", onPointerLeave);
      }
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      for (const item of disposables) {
        item.dispose();
      }
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
