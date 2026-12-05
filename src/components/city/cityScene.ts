import * as THREE from "three";
import {
  createAnimatedRiverMaterial,
  createNightSkyMaterial,
  createSkylineTowerMaterial,
} from "./cityShaders";
import {
  createAvenueRoadTextures,
  createBrickApartmentTextures,
  createGlassTowerTextures,
  createLimestoneAshlarTextures,
  createNightEnvironmentTexture,
  createSidewalkTextures,
  createStorefrontTextures,
} from "./cityTextures";
import { buildResidentialTargetAndStudio } from "./studioRoom";
import {
  type PedestrianActor,
  buildPedestrian,
  buildSidewalkCanopyShed,
  buildTrafficSignalArm,
  buildWinterStreetTree,
} from "./streetLife";

export type CitySceneOptions = {
  onReady?: () => void;
  onContextLost?: () => void;
};

export type CitySceneHandle = {
  setProgress: (progress: number) => void;
  setActive: (active: boolean) => void;
  dispose: () => void;
};

const BG_HEX = 0x060b16;
const FOG_HEX = 0x0a1324;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function createRadialGlowTexture(
  inner: string,
  mid: string,
  outer: string,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 2, 128, 128, 128);
    grad.addColorStop(0, inner);
    grad.addColorStop(0.45, mid);
    grad.addColorStop(1, outer);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 128, 8, 64, 128, 118);
    grad.addColorStop(0, "rgba(0, 0, 0, 0.85)");
    grad.addColorStop(0.6, "rgba(0, 0, 0, 0.48)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.save();
    ctx.translate(64, 128);
    ctx.scale(0.55, 1);
    ctx.translate(-64, -128);
    ctx.fillStyle = grad;
    ctx.fillRect(-64, 0, 256, 256);
    ctx.restore();
  }
  return new THREE.CanvasTexture(canvas);
}

/**
 * Generates crisp subtle asphalt surface texture with right-turn lane markings near intersection.
 */
function createRightTurnArrowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    ctx.fillStyle = "rgba(218, 226, 238, 0.72)";
    // Vertical shaft
    ctx.fillRect(108, 96, 28, 140);
    // Curved right-turn branch & arrowhead pointing +X (right)
    ctx.beginPath();
    ctx.moveTo(108, 130);
    ctx.quadraticCurveTo(116, 62, 186, 62);
    ctx.lineTo(186, 86);
    ctx.quadraticCurveTo(136, 86, 136, 136);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(184, 34);
    ctx.lineTo(234, 74);
    ctx.lineTo(184, 114);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function mountCityScene(
  container: HTMLElement,
  options: CitySceneOptions = {},
): CitySceneHandle | null {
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
    ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <=
      4;

  const initialWidth = Math.max(container.clientWidth, 1);
  const initialHeight = Math.max(container.clientHeight, 1);

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, isLowMemory ? 1.25 : 1.5),
  );
  renderer.setSize(initialWidth, initialHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG_HEX);
  scene.fog = new THREE.FogExp2(FOG_HEX, 0.0017);

  // Night-sky & urban horizon PMREM reflections for physically plausible pavement, glazing & vehicles
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envSrcTex = createNightEnvironmentTexture();
  const envRT = track(pmrem.fromEquirectangular(envSrcTex));
  envSrcTex.dispose();
  pmrem.dispose();
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.85;

  const camera = new THREE.PerspectiveCamera(
    46,
    initialWidth / initialHeight,
    0.15,
    460,
  );

  // Balanced nocturnal NYC illumination: cool skyline ambient + shadow-casting moon/city key
  const hemiLight = new THREE.HemisphereLight(0x78a0e0, 0x2a2d3a, 1.52);
  scene.add(hemiLight);

  const moonLight = new THREE.DirectionalLight(0xb6d2f8, 1.05);
  moonLight.position.set(-30, 74, 34);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(1024, 1024);
  moonLight.shadow.camera.near = 10;
  moonLight.shadow.camera.far = 185;
  moonLight.shadow.camera.left = -48;
  moonLight.shadow.camera.right = 48;
  moonLight.shadow.camera.top = 60;
  moonLight.shadow.camera.bottom = -48;
  moonLight.shadow.bias = -0.0005;
  scene.add(moonLight);

  const skylineFillLight = new THREE.DirectionalLight(0x82aae2, 0.48);
  skylineFillLight.position.set(26, 36, -82);
  scene.add(skylineFillLight);

  let isDisposed = false;
  let isReadyNotified = false;
  const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

  // 1. Resolution-Independent GLSL Night Sky Dome (zero raster stretch or pixelation)
  const skyMat = track(createNightSkyMaterial());
  const skyBackdrop = new THREE.Mesh(
    track(new THREE.PlaneGeometry(580, 310)),
    skyMat,
  );
  skyBackdrop.position.set(0, 82, -315);
  scene.add(skyBackdrop);

  // 2. Live Animated 3D GLSL River + Bulkhead Esplanade + Detailed Suspension Bridge (z = -126 to -235)
  const riverMat = track(createAnimatedRiverMaterial());
  const riverMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(520, 128)),
    riverMat,
  );
  riverMesh.rotation.x = -Math.PI * 0.5;
  riverMesh.position.set(0, -0.68, -188);
  scene.add(riverMesh);

  // Near-shore granite bulkhead promenade (z = -126) & rhythmic warm esplanade bollards
  const bulkheadMat = track(
    new THREE.MeshStandardMaterial({ color: 0x202836, roughness: 0.84 }),
  );
  const waterfrontEdgeWall = new THREE.Mesh(
    track(new THREE.BoxGeometry(240, 1.9, 10)),
    bulkheadMat,
  );
  waterfrontEdgeWall.position.set(0, 0.05, -127);
  scene.add(waterfrontEdgeWall);

  const esplanadeCoping = new THREE.Mesh(
    track(new THREE.BoxGeometry(240, 0.22, 0.9)),
    track(new THREE.MeshStandardMaterial({ color: 0x3b465a, roughness: 0.75 })),
  );
  esplanadeCoping.position.set(0, 1.05, -122.4);
  scene.add(esplanadeCoping);

  const esplanadePostGeo = track(new THREE.CylinderGeometry(0.06, 0.08, 1.5, 6));
  const esplanadeLampGeo = track(new THREE.SphereGeometry(0.14, 8, 8));
  const esplanadeLampMat = track(new THREE.MeshBasicMaterial({ color: 0xf4c878 }));
  const esplanadePostMat = track(
    new THREE.MeshStandardMaterial({ color: 0x161d29, roughness: 0.5, metalness: 0.7 }),
  );
  for (let ex = -96; ex <= 96; ex += 12) {
    const post = new THREE.Mesh(esplanadePostGeo, esplanadePostMat);
    post.position.set(ex, 1.85, -122.4);
    scene.add(post);
    const globe = new THREE.Mesh(esplanadeLampGeo, esplanadeLampMat);
    globe.position.set(ex, 2.65, -122.4);
    scene.add(globe);
  }

  // Far-shore illuminated Manhattan/Waterfront seawall ground (z = -205 .. -305)
  const farShorePlinth = new THREE.Mesh(
    track(new THREE.BoxGeometry(440, 3.0, 108)),
    track(new THREE.MeshStandardMaterial({ color: 0x121926, roughness: 0.88 })),
  );
  farShorePlinth.position.set(0, 0.4, -256);
  scene.add(farShorePlinth);

  // Continuous dark urban plaza ground behind main intersection so side-street corners & flanking lots stay grounded
  const plazaGround = new THREE.Mesh(
    track(new THREE.PlaneGeometry(180, 72)),
    track(new THREE.MeshStandardMaterial({ color: 0x1c222e, roughness: 0.88 })),
  );
  plazaGround.rotation.x = -Math.PI * 0.5;
  plazaGround.position.set(30, -0.02, -94);
  plazaGround.receiveShadow = true;
  scene.add(plazaGround);

  // Twin-pier steel suspension bridge spanning the left-center river channel (aligned to z = -168)
  const bridgeGroup = new THREE.Group();
  const bridgeZ = -168;
  const bridgeMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1f2b42, roughness: 0.58, metalness: 0.55 }),
  );
  const bridgeDeck = new THREE.Mesh(
    track(new THREE.BoxGeometry(128, 1.1, 3.4)),
    bridgeMat,
  );
  bridgeDeck.position.set(-52, 8.2, bridgeZ);
  bridgeGroup.add(bridgeDeck);

  const bridgePierGeo = track(new THREE.BoxGeometry(1.15, 25.5, 1.0));
  const bridgeFootingGeo = track(new THREE.BoxGeometry(5.2, 2.2, 5.4));
  const bridgeCrossBeamGeo = track(new THREE.BoxGeometry(1.1, 1.3, 4.2));
  const pierBeaconMat = track(new THREE.MeshBasicMaterial({ color: 0xd4e6ff }));
  const pierBeaconGeo = track(new THREE.SphereGeometry(0.26, 8, 8));

  for (const bx of [-80, -24]) {
    const footing = new THREE.Mesh(bridgeFootingGeo, bulkheadMat);
    footing.position.set(bx, 0.2, bridgeZ);
    bridgeGroup.add(footing);

    for (const pz of [bridgeZ - 1.35, bridgeZ + 1.35]) {
      const pier = new THREE.Mesh(bridgePierGeo, bridgeMat);
      pier.position.set(bx, 12.8, pz);
      bridgeGroup.add(pier);
    }
    for (const cy of [15.5, 24.4]) {
      const cross = new THREE.Mesh(bridgeCrossBeamGeo, bridgeMat);
      cross.position.set(bx, cy, bridgeZ);
      bridgeGroup.add(cross);
    }
    const beacon = new THREE.Mesh(pierBeaconGeo, pierBeaconMat);
    beacon.position.set(bx, 26.0, bridgeZ);
    bridgeGroup.add(beacon);
  }

  // Parabolic suspension cables & pooled vertical suspender cables along both trusses
  const warmBeadMat = track(new THREE.MeshBasicMaterial({ color: 0xf4c272 }));
  const suspenderGeo = track(new THREE.CylinderGeometry(0.05, 0.05, 1, 4));
  const beadGeo = track(new THREE.BoxGeometry(0.38, 0.28, 0.38));

  for (const cz of [bridgeZ - 1.35, bridgeZ + 1.35]) {
    const cableCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-80, 25.0, cz),
      new THREE.Vector3(-52, 11.4, cz),
      new THREE.Vector3(-24, 25.0, cz),
    );
    bridgeGroup.add(
      new THREE.Mesh(
        track(new THREE.TubeGeometry(cableCurve, 24, 0.22, 6, false)),
        bridgeMat,
      ),
    );
    // Outer approach cables
    for (const [x1, x2] of [
      [-114, -80],
      [-24, 10],
    ]) {
      const startY = x1 === -114 ? 8.6 : 25.0;
      const endY = x1 === -114 ? 25.0 : 8.6;
      const approachCurve = new THREE.LineCurve3(
        new THREE.Vector3(x1, startY, cz),
        new THREE.Vector3(x2, endY, cz),
      );
      bridgeGroup.add(
        new THREE.Mesh(
          track(new THREE.TubeGeometry(approachCurve, 6, 0.16, 5, false)),
          bridgeMat,
        ),
      );
    }

    // Vertical suspender hangers between towers (-76 .. -28)
    for (let sx = -76; sx <= -28; sx += 4.8) {
      const spanT = (sx + 80) / 56;
      const pnt = cableCurve.getPoint(spanT);
      const hangerH = Math.max(0.6, pnt.y - 8.6);
      const hanger = new THREE.Mesh(suspenderGeo, bridgeMat);
      hanger.scale.y = hangerH;
      hanger.position.set(sx, 8.6 + hangerH * 0.5, cz);
      bridgeGroup.add(hanger);

      if (cz > bridgeZ) {
        const cableLamp = new THREE.Mesh(beadGeo, warmBeadMat);
        cableLamp.scale.setScalar(0.8);
        cableLamp.position.set(sx, pnt.y + 0.2, cz);
        bridgeGroup.add(cableLamp);
      }
    }
  }

  // Deck streetlights & subtle moving bridge vehicle light glints
  for (let i = 0; i < 28; i++) {
    const bead = new THREE.Mesh(beadGeo, warmBeadMat);
    bead.position.set(-112 + i * 4.4, 9.0, bridgeZ + 1.45);
    bridgeGroup.add(bead);
  }
  const bridgeCarGlints: Array<{ mesh: THREE.Mesh; offset: number; speed: number; dir: 1 | -1 }> = [];
  const bridgeCarHeadMat = track(new THREE.MeshBasicMaterial({ color: 0xf6e6c4 }));
  const bridgeCarTailMat = track(new THREE.MeshBasicMaterial({ color: 0xe64c42 }));
  const bridgeCarGeo = track(new THREE.BoxGeometry(0.95, 0.34, 0.42));
  for (let i = 0; i < 6; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const carGlint = new THREE.Mesh(
      bridgeCarGeo,
      dir > 0 ? bridgeCarHeadMat : bridgeCarTailMat,
    );
    carGlint.position.set(-52, 8.95, bridgeZ + (dir > 0 ? 0.65 : -0.65));
    bridgeGroup.add(carGlint);
    bridgeCarGlints.push({
      mesh: carGlint,
      offset: i / 6,
      speed: 0.055 + (i % 3) * 0.012,
      dir,
    });
  }
  scene.add(bridgeGroup);

  // 3. Distinct Architectural PBR Facade Materials (Brick, Limestone Ashlar, Slate, Curtain Glass)
  const prepFacadeMat = (
    texSet: ReturnType<typeof createBrickApartmentTextures>,
    rx: number,
    ry: number,
    emissiveIntensity: number,
    metalness = 0.08,
  ) => {
    for (const tex of [
      texSet.map,
      texSet.roughnessMap,
      texSet.bumpMap,
      texSet.emissiveMap,
    ]) {
      track(tex);
      tex.anisotropy = maxAnisotropy;
      tex.repeat.set(rx, ry);
    }
    return track(
      new THREE.MeshStandardMaterial({
        map: texSet.map,
        roughnessMap: texSet.roughnessMap,
        bumpMap: texSet.bumpMap,
        bumpScale: 0.075,
        emissiveMap: texSet.emissiveMap,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity,
        roughness: 0.9,
        metalness,
      }),
    );
  };

  const brownstoneMat = prepFacadeMat(
    createBrickApartmentTextures(101, 0.24, [82, 58, 56], "paired"),
    1.25,
    2.2,
    0.72,
  );
  const slateBrickMat = prepFacadeMat(
    createBrickApartmentTextures(307, 0.22, [60, 68, 84], "classic"),
    1.2,
    2.2,
    0.7,
  );
  const limestoneAshlarMat = prepFacadeMat(
    createLimestoneAshlarTextures(419),
    1.2,
    2.4,
    0.66,
  );
  const glassCurtainMat = prepFacadeMat(
    createGlassTowerTextures(509),
    1.4,
    2.4,
    0.62,
    0.4,
  );

  const prepStoreMat = (texSet: ReturnType<typeof createStorefrontTextures>) => {
    for (const tex of [
      texSet.map,
      texSet.roughnessMap,
      texSet.bumpMap,
      texSet.emissiveMap,
    ]) {
      track(tex);
      tex.anisotropy = maxAnisotropy;
    }
    return track(
      new THREE.MeshStandardMaterial({
        map: texSet.map,
        roughnessMap: texSet.roughnessMap,
        bumpMap: texSet.bumpMap,
        bumpScale: 0.06,
        emissiveMap: texSet.emissiveMap,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.65,
        roughness: 0.85,
        metalness: 0.14,
      }),
    );
  };
  const storefrontMatA = prepStoreMat(createStorefrontTextures(701));
  const storefrontMatB = prepStoreMat(createStorefrontTextures(811));

  // 4. Road Geometry: Main Avenue (z=+50..-48) -> Open 4-Way Intersection (z=-48..-64)
  //    -> Open Right Side Street (x=+10..+92) + Continuing Waterfront Avenue (x=-12.2, z=-64..-126)
  const roadTexMain = createAvenueRoadTextures();
  for (const tex of [
    roadTexMain.map,
    roadTexMain.roughnessMap,
    roadTexMain.bumpMap,
  ]) {
    track(tex);
    tex.anisotropy = maxAnisotropy;
    tex.repeat.set(1, 6.5);
  }
  const mainRoadMat = track(
    new THREE.MeshStandardMaterial({
      map: roadTexMain.map,
      roughnessMap: roadTexMain.roughnessMap,
      bumpMap: roadTexMain.bumpMap,
      bumpScale: 0.032,
      roughness: 0.9,
      metalness: 0.15,
    }),
  );

  // Foreground-to-intersection avenue (z = +50 down to -48)
  const avenueApproach = new THREE.Mesh(
    track(new THREE.PlaneGeometry(14.8, 98)),
    mainRoadMat,
  );
  avenueApproach.rotation.x = -Math.PI * 0.5;
  avenueApproach.position.set(0, 0, 1);
  avenueApproach.receiveShadow = true;
  scene.add(avenueApproach);

  const cloneTexSet = (src: typeof roadTexMain, ry: number) => {
    const map = track(src.map.clone());
    const roughnessMap = track(src.roughnessMap.clone());
    const bumpMap = track(src.bumpMap.clone());
    for (const tex of [map, roughnessMap, bumpMap]) {
      tex.anisotropy = maxAnisotropy;
      tex.repeat.set(1, ry);
      tex.needsUpdate = true;
    }
    return { map, roughnessMap, bumpMap };
  };

  // Smooth open continuing waterfront avenue beyond z = -64 passing LEFT of hero corner building (x = -5.4)
  const roadTexCont = cloneTexSet(roadTexMain, 4.2);
  const contRoadMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(13.2, 62)),
    track(
      new THREE.MeshStandardMaterial({
        map: roadTexCont.map,
        roughnessMap: roadTexCont.roughnessMap,
        bumpMap: roadTexCont.bumpMap,
        bumpScale: 0.03,
        roughness: 0.9,
        metalness: 0.15,
      }),
    ),
  );
  contRoadMesh.rotation.x = -Math.PI * 0.5;
  contRoadMesh.position.set(-12.2, 0.002, -95);
  contRoadMesh.receiveShadow = true;
  scene.add(contRoadMesh);

  // Broad Open Intersection Plaza Box & Visible Left / Right Cross Streets (z = -48 .. -64)
  const crossRoadTex = cloneTexSet(roadTexMain, 11);
  const crossRoadMat = track(
    new THREE.MeshStandardMaterial({
      map: crossRoadTex.map,
      roughnessMap: crossRoadTex.roughnessMap,
      bumpMap: crossRoadTex.bumpMap,
      bumpScale: 0.03,
      roughness: 0.9,
      metalness: 0.15,
    }),
  );
  const crossStreetMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(14.6, 175)),
    crossRoadMat,
  );
  crossStreetMesh.rotation.x = -Math.PI * 0.5;
  crossStreetMesh.rotation.z = Math.PI * 0.5;
  crossStreetMesh.position.set(0, 0.004, -56);
  crossStreetMesh.receiveShadow = true;
  scene.add(crossStreetMesh);

  // Dark clean asphalt intersection box patch so overlapping lane lines don't cross cleanly through middle
  const intersectionBoxMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x262e3e,
      roughness: 0.85,
      metalness: 0.14,
    }),
  );
  const intersectionBox = new THREE.Mesh(
    track(new THREE.PlaneGeometry(24.0, 16.4)),
    intersectionBoxMat,
  );
  intersectionBox.rotation.x = -Math.PI * 0.5;
  intersectionBox.position.set(-4.0, 0.006, -56);
  intersectionBox.receiveShadow = true;
  scene.add(intersectionBox);

  // Crisp Crosswalks & Right-Turn Lane Arrow Markings
  const stripeMat = track(
    new THREE.MeshStandardMaterial({ color: 0xc2ccd9, roughness: 0.84 }),
  );
  // Foreground crosswalk (z = +21) & intersection entry/exit crosswalks (z = -47.2, z = -64.8)
  for (const [cx, cz] of [
    [0, 21.5],
    [0, -47.2],
    [-12.2, -64.8],
  ] as const) {
    for (let sx = -5.6; sx <= 5.6; sx += 1.4) {
      const bar = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.65, 2.5)),
        stripeMat,
      );
      bar.rotation.x = -Math.PI * 0.5;
      bar.position.set(cx + sx, 0.01, cz);
      bar.receiveShadow = true;
      scene.add(bar);
    }
  }
  // Right-hand side street crosswalk (x = +10.2, z = -50..-62)
  for (let sz = -61.5; sz <= -50.5; sz += 1.45) {
    const bar = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.5, 0.65)),
      stripeMat,
    );
    bar.rotation.x = -Math.PI * 0.5;
    bar.position.set(10.2, 0.01, sz);
    scene.add(bar);
  }
  // Right-turn directional arrow on approach lane before intersection
  const arrowTex = track(createRightTurnArrowTexture());
  const arrowPlane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(2.6, 3.2)),
    track(
      new THREE.MeshBasicMaterial({
        map: arrowTex,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      }),
    ),
  );
  arrowPlane.rotation.x = -Math.PI * 0.5;
  arrowPlane.position.set(3.2, 0.011, -38.5);
  scene.add(arrowPlane);

  // Sidewalks & Chiseled Granite Curbs Broken Cleanly by Cross Streets (NO overlapping road blockage)
  const sidewalkTex = createSidewalkTextures();
  for (const tex of [
    sidewalkTex.map,
    sidewalkTex.roughnessMap,
    sidewalkTex.bumpMap,
  ]) {
    track(tex);
    tex.anisotropy = maxAnisotropy;
    tex.repeat.set(1.2, 12);
  }
  const sidewalkMat = track(
    new THREE.MeshStandardMaterial({
      map: sidewalkTex.map,
      roughnessMap: sidewalkTex.roughnessMap,
      bumpMap: sidewalkTex.bumpMap,
      bumpScale: 0.04,
      roughness: 0.9,
      metalness: 0.08,
    }),
  );
  const curbStoneMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x454f62,
      roughness: 0.82,
      metalness: 0.08,
    }),
  );

  const addSidewalkBlock = (
    x: number,
    z: number,
    w: number,
    d: number,
    curbSides: Array<"left" | "right" | "front" | "back">,
  ) => {
    const sw = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.22, d)), sidewalkMat);
    sw.position.set(x, 0.11, z);
    sw.receiveShadow = true;
    scene.add(sw);

    for (const edge of curbSides) {
      const cw = edge === "left" || edge === "right" ? 0.3 : w;
      const cd = edge === "front" || edge === "back" ? 0.3 : d;
      const cx =
        edge === "left" ? x - w * 0.5 : edge === "right" ? x + w * 0.5 : x;
      const cz =
        edge === "front" ? z + d * 0.5 : edge === "back" ? z - d * 0.5 : z;
      const curb = new THREE.Mesh(
        track(new THREE.BoxGeometry(cw, 0.25, cd)),
        curbStoneMat,
      );
      curb.position.set(cx, 0.125, cz);
      curb.receiveShadow = true;
      curb.castShadow = true;
      scene.add(curb);
    }
  };

  // Left & Right sidewalks south of intersection (z = +50 .. -47.5)
  addSidewalkBlock(-11.4, 1.25, 8.0, 97.5, ["right", "back"]);
  addSidewalkBlock(11.4, 1.25, 8.0, 97.5, ["left", "back"]);
  // Right-hand side street sidewalks (x = +12 .. +92) & waterfront avenue sidewalks (z = -64.5 .. -128)
  addSidewalkBlock(52.0, -45.5, 80.0, 4.2, ["back"]);
  addSidewalkBlock(52.0, -65.8, 80.0, 4.2, ["front"]);
  addSidewalkBlock(-23.0, -96.0, 8.0, 63.0, ["right"]);
  addSidewalkBlock(-3.2, -96.0, 4.8, 63.0, ["left", "front"]);

  // 5. Curved Gooseneck Cobra-Head Streetlamps + Overlapping PointLights (Including Along Side Street!)
  const warmGlowTex = track(
    createRadialGlowTexture(
      "rgba(255, 210, 140, 0.72)",
      "rgba(240, 168, 78, 0.22)",
      "rgba(240, 168, 78, 0)",
    ),
  );
  const coolGlowTex = track(
    createRadialGlowTexture(
      "rgba(165, 208, 255, 0.45)",
      "rgba(105, 160, 225, 0.14)",
      "rgba(105, 160, 225, 0)",
    ),
  );
  const castIronMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e2530,
      roughness: 0.42,
      metalness: 0.72,
    }),
  );
  const emitterGlassMat = track(
    new THREE.MeshBasicMaterial({ color: 0xffdfa8 }),
  );
  const puddleGlowMat = track(
    new THREE.MeshBasicMaterial({
      map: warmGlowTex,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );

  const buildNYCStreetlamp = (
    x: number,
    z: number,
    sideSign: -1 | 1,
    addPointLight: boolean,
    rotY = 0,
  ) => {
    const lampGroup = new THREE.Group();
    lampGroup.position.set(x, 0.22, z);
    lampGroup.rotation.y = rotY;

    const base = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.22, 0.29, 0.85, 8)),
      castIronMat,
    );
    base.position.y = 0.425;
    base.castShadow = true;
    lampGroup.add(base);

    const shaft = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.085, 0.14, 5.4, 10)),
      castIronMat,
    );
    shaft.position.y = 3.55;
    shaft.castShadow = true;
    lampGroup.add(shaft);

    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 6.2, 0),
      new THREE.Vector3(-sideSign * 0.65, 6.95, 0),
      new THREE.Vector3(-sideSign * 1.75, 6.65, 0),
    );
    lampGroup.add(
      new THREE.Mesh(track(new THREE.TubeGeometry(curve, 12, 0.055, 8, false)), castIronMat),
    );

    const hood = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.68, 0.14, 0.34)),
      castIronMat,
    );
    hood.position.set(-sideSign * 1.92, 6.64, 0);
    hood.rotation.z = sideSign * 0.08;
    lampGroup.add(hood);

    const lens = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.14, 0.16, 0.06, 12)),
      emitterGlassMat,
    );
    lens.position.set(-sideSign * 1.96, 6.55, 0);
    lampGroup.add(lens);

    const halo = new THREE.Sprite(
      track(
        new THREE.SpriteMaterial({
          map: warmGlowTex,
          transparent: true,
          opacity: 0.34,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    halo.position.set(-sideSign * 1.96, 6.42, 0);
    halo.scale.set(2.2, 1.7, 1);
    lampGroup.add(halo);
    scene.add(lampGroup);

    const roadPool = new THREE.Mesh(
      track(new THREE.PlaneGeometry(5.6, 11.5)),
      puddleGlowMat,
    );
    roadPool.rotation.x = -Math.PI * 0.5;
    roadPool.position.set(
      x - Math.cos(rotY) * sideSign * 2.4,
      0.015,
      z + Math.sin(rotY) * sideSign * 2.4,
    );
    scene.add(roadPool);

    if (addPointLight) {
      const pLight = new THREE.PointLight(0xffbd6d, 26, 28, 1.45);
      pLight.position.set(
        x - Math.cos(rotY) * sideSign * 2.0,
        6.1,
        z + Math.sin(rotY) * sideSign * 2.0,
      );
      scene.add(pLight);
    }
  };

  [28, 12, -4, -20, -36].forEach((lz, idx) => {
    buildNYCStreetlamp(-7.85, lz, -1, idx % 2 === 0);
    buildNYCStreetlamp(7.85, lz, 1, idx % 2 === 1);
  });
  // Streetlamps along right-hand cross street & continuing waterfront avenue
  buildNYCStreetlamp(22, -48.1, -1, true, Math.PI * 0.5);
  buildNYCStreetlamp(44, -63.9, 1, false, Math.PI * 0.5);
  buildNYCStreetlamp(-19.2, -74, -1, true);
  buildNYCStreetlamp(-19.2, -98, -1, false);

  // Cantilevered NYC Traffic Signals (left foreground signal mirroring street reference photo + main intersection)
  const contactShadowTex = track(createContactShadowTexture());
  scene.add(buildTrafficSignalArm(-7.8, -1.5, 5.6, "red", contactShadowTex, track));
  scene.add(buildTrafficSignalArm(7.8, -46.8, -6.0, "green", contactShadowTex, track));

  // Sidewalk Scaffolding Bridge Shed (right foreground block) + Winter Street Trees
  scene.add(buildSidewalkCanopyShed(9.9, 13, 27, track));
  scene.add(buildWinterStreetTree(-8.3, 18.5, 0.95, track));
  scene.add(buildWinterStreetTree(-8.3, -14.0, 1.05, track));
  scene.add(buildWinterStreetTree(8.3, -12.0, 0.95, track));
  scene.add(buildWinterStreetTree(8.3, -34.0, 1.0, track));

  // 6. Sculpted Proportional Vehicles Following Natural Intersection & Right-Turn Curves
  const carGlassMat = track(
    new THREE.MeshStandardMaterial({ color: 0x0b121c, roughness: 0.08, metalness: 0.35 }),
  );
  const tireMat = track(
    new THREE.MeshStandardMaterial({ color: 0x11151d, roughness: 0.85 }),
  );
  const alloyMat = track(
    new THREE.MeshStandardMaterial({ color: 0x737f91, roughness: 0.28, metalness: 0.85 }),
  );
  const headlightBeamMat = track(
    new THREE.MeshBasicMaterial({
      map: warmGlowTex,
      color: 0xffefd0,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const taillightGlowMat = track(new THREE.MeshBasicMaterial({ color: 0xd93838 }));
  const headlightLensMat = track(new THREE.MeshBasicMaterial({ color: 0xfff2d8 }));

  const createVehicleProfile = (variant: "sedan" | "suv") => {
    const s = new THREE.Shape();
    if (variant === "sedan") {
      s.moveTo(-2.22, 0.32);
      s.lineTo(2.22, 0.32);
      s.lineTo(2.26, 0.68);
      s.lineTo(1.52, 0.88);
      s.lineTo(0.86, 1.38);
      s.lineTo(-0.62, 1.42);
      s.lineTo(-1.45, 0.94);
      s.lineTo(-2.18, 0.84);
      s.closePath();
    } else {
      s.moveTo(-2.28, 0.36);
      s.lineTo(2.28, 0.36);
      s.lineTo(2.3, 0.84);
      s.lineTo(1.48, 1.02);
      s.lineTo(0.88, 1.62);
      s.lineTo(-1.68, 1.62);
      s.lineTo(-2.22, 1.04);
      s.closePath();
    }
    return s;
  };

  const sedanGeo = track(
    new THREE.ExtrudeGeometry(createVehicleProfile("sedan"), {
      depth: 1.72,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2,
    }),
  );
  sedanGeo.center();

  const suvGeo = track(
    new THREE.ExtrudeGeometry(createVehicleProfile("suv"), {
      depth: 1.84,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2,
    }),
  );
  suvGeo.center();

  const buildDetailedVehicle = (
    variant: "sedan" | "suv",
    paintHex: number,
  ): THREE.Group => {
    const car = new THREE.Group();
    const bodyMat = track(
      new THREE.MeshStandardMaterial({ color: paintHex, roughness: 0.24, metalness: 0.72 }),
    );
    const chassis = new THREE.Mesh(variant === "sedan" ? sedanGeo : suvGeo, bodyMat);
    chassis.rotation.y = -Math.PI * 0.5;
    chassis.position.y = variant === "sedan" ? 0.86 : 0.98;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    car.add(chassis);

    const cabinW = variant === "sedan" ? 1.78 : 1.9;
    const cabinH = variant === "sedan" ? 0.46 : 0.52;
    const cabinD = variant === "sedan" ? 2.05 : 2.45;
    const cabinGlass = new THREE.Mesh(
      track(new THREE.BoxGeometry(cabinW, cabinH, cabinD)),
      carGlassMat,
    );
    cabinGlass.position.set(0, variant === "sedan" ? 1.15 : 1.32, -0.18);
    car.add(cabinGlass);

    const windshield = new THREE.Mesh(
      track(new THREE.PlaneGeometry(cabinW * 0.94, variant === "sedan" ? 0.72 : 0.78)),
      carGlassMat,
    );
    windshield.position.set(0, variant === "sedan" ? 1.16 : 1.32, variant === "sedan" ? 1.12 : 1.18);
    windshield.rotation.x = variant === "sedan" ? -0.92 : -0.78;
    car.add(windshield);

    const grille = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.22, 0.05)), tireMat);
    grille.position.set(0, 0.54, 2.34);
    car.add(grille);

    const wheelR = variant === "sedan" ? 0.34 : 0.38;
    const trackW = variant === "sedan" ? 0.88 : 0.94;
    for (const wx of [-trackW, trackW]) {
      for (const wz of [-1.42, 1.42]) {
        const tire = new THREE.Mesh(
          track(new THREE.CylinderGeometry(wheelR, wheelR, 0.24, 16)),
          tireMat,
        );
        tire.rotation.z = Math.PI * 0.5;
        tire.position.set(wx, wheelR, wz);
        tire.castShadow = true;
        car.add(tire);

        const rim = new THREE.Mesh(
          track(new THREE.CylinderGeometry(wheelR * 0.58, wheelR * 0.58, 0.25, 12)),
          alloyMat,
        );
        rim.rotation.z = Math.PI * 0.5;
        rim.position.set(wx, wheelR, wz);
        car.add(rim);
      }
    }

    const shadowPlane = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.4, 5.1)),
      track(
        new THREE.MeshBasicMaterial({
          map: contactShadowTex,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        }),
      ),
    );
    shadowPlane.rotation.x = -Math.PI * 0.5;
    shadowPlane.position.y = 0.012;
    car.add(shadowPlane);

    for (const lx of [-0.62, 0.62]) {
      const hLamp = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.3, 0.11, 0.06)),
        headlightLensMat,
      );
      hLamp.position.set(lx, 0.6, 2.35);
      car.add(hLamp);

      const tLamp = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.4, 0.08, 0.06)),
        taillightGlowMat,
      );
      tLamp.position.set(lx, 0.72, -2.35);
      car.add(tLamp);
    }

    const tailBar = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.18, 0.035, 0.05)),
      taillightGlowMat,
    );
    tailBar.position.set(0, 0.72, -2.35);
    car.add(tailBar);

    const beamCone = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.6, 8.5)),
      headlightBeamMat,
    );
    beamCone.rotation.x = -Math.PI * 0.5;
    beamCone.position.set(0, 0.018, 6.2);
    car.add(beamCone);

    return car;
  };

  // Continuous traffic curves:
  // Path A: South/forward lane slowing & turning cleanly RIGHT onto the visible side street!
  const rightTurnCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(3.2, 0, 26),
    new THREE.Vector3(3.2, 0, -14),
    new THREE.Vector3(3.2, 0, -40),
    new THREE.Vector3(4.2, 0, -52),
    new THREE.Vector3(10.5, 0, -58.8),
    new THREE.Vector3(36, 0, -59.5),
    new THREE.Vector3(78, 0, -59.5),
  ]);
  // Path B: Forward-through traffic curving smoothly around intersection left past corner block down waterfront avenue
  const throughAvenueCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.2, 0, 12),
    new THREE.Vector3(2.0, 0, -32),
    new THREE.Vector3(0.4, 0, -50),
    new THREE.Vector3(-6.8, 0, -64),
    new THREE.Vector3(-9.2, 0, -86),
    new THREE.Vector3(-9.2, 0, -126),
  ]);
  // Path C: Oncoming lane emerging smoothly past waterfront extension back down main avenue
  const oncomingCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-13.8, 0, -124),
    new THREE.Vector3(-13.8, 0, -84),
    new THREE.Vector3(-9.8, 0, -64),
    new THREE.Vector3(-3.2, 0, -48),
    new THREE.Vector3(-3.2, 0, -8),
    new THREE.Vector3(-3.2, 0, 42),
  ]);

  type TrafficRunner = {
    group: THREE.Group;
    curve: THREE.CatmullRomCurve3;
    offset: number;
    cycleSpeed: number;
    slowDownInTurn: boolean;
  };

  const trafficRunners: TrafficRunner[] = [
    { group: buildDetailedVehicle("sedan", 0x162234), curve: rightTurnCurve, offset: 0.34, cycleSpeed: 0.045, slowDownInTurn: true },
    { group: buildDetailedVehicle("suv", 0x222936), curve: rightTurnCurve, offset: 0.56, cycleSpeed: 0.045, slowDownInTurn: true },
    { group: buildDetailedVehicle("sedan", 0x2a2f3a), curve: throughAvenueCurve, offset: 0.44, cycleSpeed: 0.042, slowDownInTurn: false },
    { group: buildDetailedVehicle("suv", 0x19202b), curve: oncomingCurve, offset: 0.62, cycleSpeed: 0.04, slowDownInTurn: false },
  ];
  for (const tr of trafficRunners) {
    scene.add(tr.group);
  }

  // 7. Grounded Sidewalk & Crosswalk-Corner Pedestrians (Realistic Human Scale 1.68-1.82m)
  const pedestrians: PedestrianActor[] = [
    // Left sidewalk pedestrians
    buildPedestrian({ x: -8.9, z: 22.0, coatHex: 0x3b4454, trouserHex: 0x1a1e26, heightScale: 1.0, walking: true, speed: 1.0, dir: -1, minCoord: -44, maxCoord: 30, phaseOffset: 0.2, hasBag: true }, contactShadowTex, track),
    buildPedestrian({ x: -10.3, z: 14.5, coatHex: 0x5c4b3c, trouserHex: 0x1d232e, heightScale: 0.96, walking: true, speed: 0.92, dir: 1, minCoord: -42, maxCoord: 30, phaseOffset: 1.8 }, contactShadowTex, track),
    buildPedestrian({ x: -9.5, z: -8.0, coatHex: 0x252c38, trouserHex: 0x181c24, heightScale: 1.02, walking: true, speed: 1.08, dir: -1, minCoord: -44, maxCoord: 28, phaseOffset: 3.1 }, contactShadowTex, track),
    buildPedestrian({ x: -8.8, z: -45.5, coatHex: 0x4b2f35, trouserHex: 0x1b2028, heightScale: 0.95, walking: false, standingYaw: 0.2 }, contactShadowTex, track),
    buildPedestrian({ x: -9.6, z: -45.9, coatHex: 0x2b3644, trouserHex: 0x181c24, heightScale: 1.01, walking: false, standingYaw: -0.35, hasBag: true }, contactShadowTex, track),

    // Right sidewalk & under-shed pedestrians
    buildPedestrian({ x: 9.2, z: 21.0, coatHex: 0x46504a, trouserHex: 0x1b2029, heightScale: 0.99, walking: true, speed: 0.95, dir: -1, minCoord: -42, maxCoord: 30, phaseOffset: 0.9 }, contactShadowTex, track),
    buildPedestrian({ x: 10.6, z: 16.0, coatHex: 0x2b303a, trouserHex: 0x181c24, heightScale: 0.94, walking: true, speed: 0.88, dir: 1, minCoord: -40, maxCoord: 30, phaseOffset: 2.5, hasBag: true }, contactShadowTex, track),
    buildPedestrian({ x: 9.0, z: -2.0, coatHex: 0x62503e, trouserHex: 0x202632, heightScale: 1.02, walking: false, standingYaw: -1.3 }, contactShadowTex, track),
    buildPedestrian({ x: 9.5, z: -20.0, coatHex: 0x293342, trouserHex: 0x1a1e26, heightScale: 0.97, walking: true, speed: 1.02, dir: -1, minCoord: -43, maxCoord: 26, phaseOffset: 4.1 }, contactShadowTex, track),
    buildPedestrian({ x: 8.8, z: -45.4, coatHex: 0x3b4452, trouserHex: 0x191d25, heightScale: 1.0, walking: false, standingYaw: Math.PI - 0.15 }, contactShadowTex, track),

    // Pedestrians strolling down the visible right-hand side street sidewalk!
    buildPedestrian({ x: 18.0, z: -45.2, coatHex: 0x56463a, trouserHex: 0x1b2028, heightScale: 0.97, walking: true, axis: "x", speed: 0.95, dir: 1, minCoord: 13, maxCoord: 42, phaseOffset: 1.2 }, contactShadowTex, track),
    buildPedestrian({ x: 26.0, z: -65.5, coatHex: 0x2b3444, trouserHex: 0x181c24, heightScale: 1.01, walking: true, axis: "x", speed: 0.9, dir: -1, minCoord: 14, maxCoord: 45, phaseOffset: 2.7, hasBag: true }, contactShadowTex, track),
  ];
  for (const p of pedestrians) {
    scene.add(p.group);
  }

  // 8. Tall Stepped NYC Canyon Blocks + Right Side-Street Flanking Buildings
  const stoneTrimMat = track(
    new THREE.MeshStandardMaterial({ color: 0x394354, roughness: 0.82, metalness: 0.1 }),
  );
  const darkMetalTrimMat = track(
    new THREE.MeshStandardMaterial({ color: 0x161c26, roughness: 0.45, metalness: 0.65 }),
  );
  const waterTowerWoodMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3b2f2a, roughness: 0.86 }),
  );

  // Pooled unit geometries shared across repeated trim/rooftop details to keep GPU memory minimal
  const unitBoxGeo = track(new THREE.BoxGeometry(1, 1, 1));
  const sharedWaterLegGeo = track(new THREE.CylinderGeometry(1.05, 1.35, 2.2, 8));
  const sharedWaterBarrelGeo = track(new THREE.CylinderGeometry(1.3, 1.3, 2.5, 12));
  const sharedWaterCapGeo = track(new THREE.ConeGeometry(1.45, 1.0, 12));

  const buildVariedNYCBuilding = (cfg: {
    x: number;
    z: number;
    w: number;
    podiumH: number;
    setbackH?: number;
    d: number;
    mat: THREE.Material;
    upperMat?: THREE.Material;
    faceAxis?: "x" | "z";
    withStorefront?: boolean;
    withWaterTower?: boolean;
    withBalconies?: boolean;
    withFireEscapeSide?: -1 | 1 | 0;
  }) => {
    const startY = cfg.withStorefront ? 4.6 : 0;
    const podiumBodyH = cfg.podiumH - startY;

    const podium = new THREE.Mesh(unitBoxGeo, cfg.mat);
    podium.scale.set(cfg.w, podiumBodyH, cfg.d);
    podium.position.set(cfg.x, startY + podiumBodyH * 0.5, cfg.z);
    podium.castShadow = true;
    podium.receiveShadow = true;
    scene.add(podium);

    const sideSign = cfg.x < 0 ? 1 : -1;
    const faceX = cfg.x + sideSign * (cfg.w * 0.5);

    if (cfg.faceAxis !== "z") {
      for (const pz of [cfg.z - cfg.d * 0.42, cfg.z, cfg.z + cfg.d * 0.42]) {
        const pilaster = new THREE.Mesh(unitBoxGeo, stoneTrimMat);
        pilaster.scale.set(0.45, cfg.podiumH, 0.55);
        pilaster.position.set(faceX, cfg.podiumH * 0.5, pz);
        pilaster.castShadow = true;
        scene.add(pilaster);
      }
    }

    if (cfg.withStorefront) {
      const storeMat = cfg.x < 0 ? storefrontMatA : storefrontMatB;
      const store = new THREE.Mesh(unitBoxGeo, storeMat);
      store.scale.set(cfg.w, 4.6, cfg.d);
      store.position.set(cfg.x, 2.3, cfg.z);
      store.receiveShadow = true;
      scene.add(store);

      const corniceStone = new THREE.Mesh(unitBoxGeo, stoneTrimMat);
      corniceStone.scale.set(cfg.w + 0.4, 0.35, cfg.d + 0.4);
      corniceStone.position.set(cfg.x, 4.65, cfg.z);
      scene.add(corniceStone);

      if (cfg.faceAxis !== "z") {
        const awning = new THREE.Mesh(unitBoxGeo, darkMetalTrimMat);
        awning.scale.set(1.15, 0.22, cfg.d * 0.62);
        awning.position.set(faceX + sideSign * 0.52, 3.95, cfg.z);
        awning.rotation.z = sideSign * -0.24;
        scene.add(awning);
      }
    }

    const podiumCornice = new THREE.Mesh(unitBoxGeo, stoneTrimMat);
    podiumCornice.scale.set(cfg.w + 0.7, 0.65, cfg.d + 0.7);
    podiumCornice.position.set(cfg.x, cfg.podiumH + 0.32, cfg.z);
    scene.add(podiumCornice);

    let topH = cfg.podiumH;
    if (cfg.setbackH && cfg.setbackH > 0) {
      const sw = cfg.w * 0.76;
      const sd = cfg.d * 0.78;
      const sx = cfg.x - sideSign * (cfg.w * 0.11);
      const setback = new THREE.Mesh(unitBoxGeo, cfg.upperMat ?? cfg.mat);
      setback.scale.set(sw, cfg.setbackH, sd);
      setback.position.set(sx, cfg.podiumH + cfg.setbackH * 0.5, cfg.z);
      setback.castShadow = true;
      setback.receiveShadow = true;
      scene.add(setback);

      const crown = new THREE.Mesh(unitBoxGeo, stoneTrimMat);
      crown.scale.set(sw + 0.5, 0.65, sd + 0.5);
      crown.position.set(sx, cfg.podiumH + cfg.setbackH + 0.32, cfg.z);
      scene.add(crown);
      topH = cfg.podiumH + cfg.setbackH;
    }

    if (cfg.withFireEscapeSide) {
      for (let fy = 7.5; fy < cfg.podiumH - 3.0; fy += 4.2) {
        const grid = new THREE.Mesh(unitBoxGeo, darkMetalTrimMat);
        grid.scale.set(0.95, 0.14, cfg.d * 0.36);
        grid.position.set(faceX + sideSign * 0.45, fy, cfg.z - cfg.d * 0.16);
        scene.add(grid);
        const rail = new THREE.Mesh(unitBoxGeo, darkMetalTrimMat);
        rail.scale.set(0.06, 0.75, cfg.d * 0.36);
        rail.position.set(faceX + sideSign * 0.9, fy + 0.42, cfg.z - cfg.d * 0.16);
        scene.add(rail);
      }
    } else if (cfg.withBalconies) {
      for (let by = 9.5; by < cfg.podiumH - 4.0; by += 5.4) {
        const slab = new THREE.Mesh(unitBoxGeo, stoneTrimMat);
        slab.scale.set(0.85, 0.14, 3.2);
        slab.position.set(faceX + sideSign * 0.4, by, cfg.z + cfg.d * 0.2);
        scene.add(slab);
      }
    }

    if (cfg.withWaterTower) {
      const legs = new THREE.Mesh(sharedWaterLegGeo, darkMetalTrimMat);
      legs.position.set(cfg.x, topH + 1.4, cfg.z);
      scene.add(legs);
      const barrel = new THREE.Mesh(sharedWaterBarrelGeo, waterTowerWoodMat);
      barrel.position.set(cfg.x, topH + 3.6, cfg.z);
      scene.add(barrel);
      const cap = new THREE.Mesh(sharedWaterCapGeo, darkMetalTrimMat);
      cap.position.set(cfg.x, topH + 5.3, cfg.z);
      scene.add(cap);
    }
  };

  // Left Foreground & Mid-Avenue Tall Canyon Blocks (z=+31 .. -32, cleanly stopping before z=-48 cross street!)
  buildVariedNYCBuilding({
    x: -21.2, z: 31, w: 12.0, podiumH: 26, setbackH: 18, d: 18,
    mat: brownstoneMat, upperMat: limestoneAshlarMat, withStorefront: true, withFireEscapeSide: 1,
  });
  buildVariedNYCBuilding({
    x: -21.5, z: 10, w: 12.4, podiumH: 31, setbackH: 22, d: 18,
    mat: limestoneAshlarMat, upperMat: glassCurtainMat, withStorefront: true, withBalconies: true,
  });
  buildVariedNYCBuilding({
    x: -21.5, z: -11, w: 12.2, podiumH: 25, setbackH: 24, d: 18,
    mat: glassCurtainMat, withStorefront: true, withWaterTower: true,
  });
  buildVariedNYCBuilding({
    x: -22.0, z: -33, w: 12.5, podiumH: 24, setbackH: 13, d: 17,
    mat: brownstoneMat, withStorefront: true, withFireEscapeSide: 1,
  });
  // Far-left blocks beyond cross street keep x <= -20 so continuing waterfront avenue (x=-12.2) is completely clear!
  buildVariedNYCBuilding({
    x: -33.5, z: -78, w: 14.0, podiumH: 22, setbackH: 14, d: 20,
    mat: slateBrickMat, withBalconies: true,
  });
  buildVariedNYCBuilding({
    x: -34.0, z: -102, w: 14.0, podiumH: 26, d: 20,
    mat: brownstoneMat,
  });

  // Right Foreground & Mid-Avenue Tall Canyon Blocks (z=+31 .. -33, cleanly stopping before z=-48 cross street!)
  buildVariedNYCBuilding({
    x: 21.2, z: 31, w: 12.0, podiumH: 30, setbackH: 22, d: 18,
    mat: limestoneAshlarMat, withStorefront: true, withBalconies: true,
  });
  buildVariedNYCBuilding({
    x: 21.5, z: 10, w: 12.4, podiumH: 27, setbackH: 20, d: 18,
    mat: brownstoneMat, upperMat: slateBrickMat, withStorefront: true, withFireEscapeSide: -1,
  });
  buildVariedNYCBuilding({
    x: 21.5, z: -11, w: 12.2, podiumH: 29, setbackH: 24, d: 18,
    mat: glassCurtainMat, withStorefront: true, withWaterTower: true,
  });
  buildVariedNYCBuilding({
    x: 22.0, z: -33, w: 12.5, podiumH: 23, setbackH: 14, d: 17,
    mat: slateBrickMat, withStorefront: true,
  });

  // Visible Right-Hand Side Street Brownstones Lining Both North & South Curbs (x = +22 .. +66)
  buildVariedNYCBuilding({
    x: 26.5, z: -35.0, w: 16.0, podiumH: 17, setbackH: 11, d: 12,
    mat: brownstoneMat, faceAxis: "z", withStorefront: true,
  });
  buildVariedNYCBuilding({
    x: 47.0, z: -35.0, w: 18.0, podiumH: 21, d: 12,
    mat: limestoneAshlarMat, faceAxis: "z", withStorefront: true,
  });
  buildVariedNYCBuilding({
    x: 20.6, z: -76.5, w: 15.2, podiumH: 12.0, d: 15,
    mat: brownstoneMat, faceAxis: "z", withStorefront: true,
  });
  buildVariedNYCBuilding({
    x: 41.0, z: -77.5, w: 18.0, podiumH: 11.5, d: 15,
    mat: limestoneAshlarMat, faceAxis: "z",
  });

  // Dense Multi-Tiered 3D Manhattan Skyline (0 MB VRAM GLSL towers + Art-Deco crown spires across the river!)
  const beaconRedMat = track(new THREE.MeshBasicMaterial({ color: 0xd94848 }));
  const warmCrownMat = track(new THREE.MeshBasicMaterial({ color: 0xf0c47a }));
  const coolCrownMat = track(new THREE.MeshBasicMaterial({ color: 0x9ec0f4 }));
  const sharedSpireGeo = track(new THREE.CylinderGeometry(0.09, 0.36, 1, 8));
  const sharedBeaconGeo = track(new THREE.SphereGeometry(0.32, 8, 8));

  const shaderGlassWarm = track(
    createSkylineTowerMaterial({
      seed: 11.4,
      baseColor: [0.095, 0.125, 0.19],
      colsPerUnit: 0.62,
      rowsPerUnit: 0.34,
      litRatio: 0.34,
      warmBias: 0.68,
    }),
  );
  const shaderGlassCool = track(
    createSkylineTowerMaterial({
      seed: 27.8,
      baseColor: [0.06, 0.1, 0.175],
      colsPerUnit: 0.68,
      rowsPerUnit: 0.36,
      litRatio: 0.3,
      warmBias: 0.42,
    }),
  );
  const shaderLimestoneArtDeco = track(
    createSkylineTowerMaterial({
      seed: 43.2,
      baseColor: [0.165, 0.175, 0.215],
      colsPerUnit: 0.48,
      rowsPerUnit: 0.29,
      litRatio: 0.28,
      warmBias: 0.78,
    }),
  );
  const shaderBronzeTower = track(
    createSkylineTowerMaterial({
      seed: 61.9,
      baseColor: [0.075, 0.082, 0.115],
      colsPerUnit: 0.58,
      rowsPerUnit: 0.33,
      litRatio: 0.32,
      warmBias: 0.64,
    }),
  );

  // Midground bridge-anchoring blocks + continuous far-shore Manhattan financial skyline wall
  const skylineTowers: Array<{
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
    mat: THREE.Material;
    crown?: "artdeco" | "chrysler" | "modern" | "terrace";
  }> = [
    // Midground flanking canyon towers
    { x: -39, z: 6, w: 17, h: 58, d: 18, mat: glassCurtainMat, crown: "modern" },
    { x: 39, z: -4, w: 17, h: 64, d: 18, mat: limestoneAshlarMat, crown: "terrace" },
    { x: -42, z: -36, w: 18, h: 72, d: 18, mat: glassCurtainMat, crown: "modern" },
    { x: 43, z: -32, w: 18, h: 66, d: 18, mat: glassCurtainMat, crown: "terrace" },
    { x: -48, z: -86, w: 18, h: 60, d: 18, mat: glassCurtainMat },
    { x: -40, z: -116, w: 14, h: 52, d: 14, mat: slateBrickMat },
    // Far-shore waterfront row (z = -208..-224) grounding both sides of the river channel
    { x: -138, z: -214, w: 22, h: 56, d: 20, mat: shaderBronzeTower, crown: "terrace" },
    { x: -112, z: -210, w: 24, h: 68, d: 20, mat: shaderGlassCool, crown: "modern" },
    { x: -86, z: -212, w: 22, h: 78, d: 20, mat: shaderGlassWarm, crown: "artdeco" },
    { x: -62, z: -214, w: 20, h: 58, d: 18, mat: shaderLimestoneArtDeco, crown: "terrace" },
    { x: -38, z: -210, w: 22, h: 72, d: 18, mat: shaderGlassCool, crown: "modern" },
    { x: -15, z: -216, w: 20, h: 64, d: 18, mat: shaderGlassWarm, crown: "terrace" },
    { x: 10, z: -214, w: 19, h: 54, d: 18, mat: shaderBronzeTower },
    { x: 32, z: -212, w: 21, h: 66, d: 18, mat: shaderGlassCool, crown: "modern" },
    { x: 56, z: -210, w: 22, h: 74, d: 20, mat: shaderLimestoneArtDeco, crown: "terrace" },
    { x: 82, z: -214, w: 24, h: 68, d: 20, mat: shaderGlassWarm, crown: "modern" },
    { x: 108, z: -212, w: 22, h: 58, d: 20, mat: shaderBronzeTower, crown: "terrace" },
    { x: 134, z: -218, w: 24, h: 52, d: 20, mat: shaderGlassCool },
    // Deep Manhattan supertall spine & iconic crowns behind waterfront row (z = -238..-274)
    { x: -124, z: -244, w: 22, h: 86, d: 22, mat: shaderGlassWarm, crown: "modern" },
    { x: -96, z: -242, w: 24, h: 98, d: 22, mat: shaderBronzeTower, crown: "artdeco" },
    { x: -68, z: -248, w: 22, h: 90, d: 22, mat: shaderGlassCool, crown: "modern" },
    { x: -46, z: -238, w: 21, h: 108, d: 20, mat: shaderLimestoneArtDeco, crown: "artdeco" },
    { x: -22, z: -252, w: 22, h: 94, d: 20, mat: shaderGlassWarm, crown: "modern" },
    { x: 2, z: -244, w: 20, h: 82, d: 20, mat: shaderGlassCool, crown: "terrace" },
    { x: 36, z: -234, w: 21, h: 104, d: 20, mat: shaderLimestoneArtDeco, crown: "chrysler" },
    { x: 64, z: -248, w: 24, h: 96, d: 22, mat: shaderBronzeTower, crown: "artdeco" },
    { x: 92, z: -242, w: 22, h: 88, d: 22, mat: shaderGlassCool, crown: "modern" },
    { x: 122, z: -250, w: 24, h: 82, d: 22, mat: shaderGlassWarm, crown: "terrace" },
    // East-side skyline towers visible looking through Pearlin's apartment picture window
    { x: 112, z: -124, w: 20, h: 72, d: 20, mat: shaderGlassWarm, crown: "modern" },
    { x: 118, z: -98, w: 22, h: 88, d: 20, mat: shaderLimestoneArtDeco, crown: "artdeco" },
    { x: 114, z: -72, w: 20, h: 76, d: 20, mat: shaderGlassCool, crown: "modern" },
    { x: 126, z: -48, w: 22, h: 68, d: 20, mat: shaderBronzeTower, crown: "terrace" },
  ];

  for (const spec of skylineTowers) {
    const tower = new THREE.Mesh(unitBoxGeo, spec.mat);
    tower.scale.set(spec.w, spec.h, spec.d);
    tower.position.set(spec.x, spec.h * 0.5, spec.z);
    scene.add(tower);

    if (spec.crown === "artdeco") {
      // Three-stepped Art-Deco crown tiers with spire & beacon
      let cy = spec.h;
      for (const [f, th, lit] of [
        [0.72, 10, false],
        [0.48, 8, true],
        [0.28, 7, false],
      ] as const) {
        const tier = new THREE.Mesh(unitBoxGeo, lit ? coolCrownMat : spec.mat);
        tier.scale.set(spec.w * f, th, spec.d * f);
        tier.position.set(spec.x, cy + th * 0.5, spec.z);
        scene.add(tier);
        cy += th;
      }
      const spire = new THREE.Mesh(sharedSpireGeo, coolCrownMat);
      spire.scale.set(1, 16, 1);
      spire.position.set(spec.x, cy + 8, spec.z);
      scene.add(spire);
      const beacon = new THREE.Mesh(sharedBeaconGeo, beaconRedMat);
      beacon.position.set(spec.x, cy + 16.2, spec.z);
      scene.add(beacon);
    } else if (spec.crown === "chrysler") {
      // Layered illuminated crescent arches tapering into a crisp silver spire
      let cy = spec.h;
      for (const [f, th] of [
        [0.76, 6],
        [0.58, 6],
        [0.42, 5],
        [0.26, 5],
      ] as const) {
        const tier = new THREE.Mesh(unitBoxGeo, spec.mat);
        tier.scale.set(spec.w * f, th, spec.d * f);
        tier.position.set(spec.x, cy + th * 0.5, spec.z);
        scene.add(tier);
        const rim = new THREE.Mesh(unitBoxGeo, warmCrownMat);
        rim.scale.set(spec.w * f + 0.3, 0.55, spec.d * f + 0.3);
        rim.position.set(spec.x, cy + th - 0.3, spec.z);
        scene.add(rim);
        cy += th;
      }
      const spire = new THREE.Mesh(sharedSpireGeo, warmCrownMat);
      spire.scale.set(1, 18, 1);
      spire.position.set(spec.x, cy + 9, spec.z);
      scene.add(spire);
      const beacon = new THREE.Mesh(sharedBeaconGeo, beaconRedMat);
      beacon.position.set(spec.x, cy + 18.2, spec.z);
      scene.add(beacon);
    } else if (spec.crown === "modern") {
      // Crown glass parapet box + glowing rooftop architectural light collar + beacon
      const crownBox = new THREE.Mesh(unitBoxGeo, spec.mat);
      crownBox.scale.set(spec.w * 0.84, 7.5, spec.d * 0.84);
      crownBox.position.set(spec.x, spec.h + 3.75, spec.z);
      scene.add(crownBox);
      const collar = new THREE.Mesh(unitBoxGeo, coolCrownMat);
      collar.scale.set(spec.w * 0.86, 0.65, spec.d * 0.86);
      collar.position.set(spec.x, spec.h + 7.4, spec.z);
      scene.add(collar);
      const spire = new THREE.Mesh(sharedSpireGeo, darkMetalTrimMat);
      spire.scale.set(1, 11, 1);
      spire.position.set(spec.x, spec.h + 13, spec.z);
      scene.add(spire);
      const beacon = new THREE.Mesh(sharedBeaconGeo, beaconRedMat);
      beacon.position.set(spec.x, spec.h + 18.6, spec.z);
      scene.add(beacon);
    } else if (spec.crown === "terrace") {
      const cap = new THREE.Mesh(unitBoxGeo, stoneTrimMat);
      cap.scale.set(spec.w * 0.72, 6, spec.d * 0.72);
      cap.position.set(spec.x, spec.h + 3, spec.z);
      scene.add(cap);
    }
  }

  // 9. Hero Corner Residential Apartment + Seamless Cozy Interior Studio (World Center X = 3.6, Z = -84)
  // Shifting +3.0 leaves the 14m waterfront avenue passing visibly past its left flank (x = -5.4)!
  const heroFacadeTex = createBrickApartmentTextures(
    909,
    0.22,
    [72, 58, 60],
    "classic",
  );
  for (const tex of [
    heroFacadeTex.map,
    heroFacadeTex.roughnessMap,
    heroFacadeTex.bumpMap,
    heroFacadeTex.emissiveMap,
  ]) {
    track(tex);
    tex.anisotropy = maxAnisotropy;
  }

  const studio = buildResidentialTargetAndStudio(heroFacadeTex, track);
  studio.group.position.x = 3.0;
  scene.add(studio.group);

  // Subtle cool urban atmospheric haze far down corridor
  const avenueHaze = new THREE.Sprite(
    track(
      new THREE.SpriteMaterial({
        map: coolGlowTex,
        transparent: true,
        opacity: 0.26,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  avenueHaze.position.set(-4, 8.0, -76);
  avenueHaze.scale.set(48, 24, 1);
  scene.add(avenueHaze);

  // 10. Continuous Camera Route (Straight Avenue Forward -> Crane/Tilt Up -> Subtle Alignment -> Window Entry)
  type CameraKeyframe = {
    t: number;
    pos: THREE.Vector3;
    target: THREE.Vector3;
    fov: number;
  };

  const keyframes: CameraKeyframe[] = [
    { t: 0.0, pos: new THREE.Vector3(0.0, 2.1, 34.0), target: new THREE.Vector3(0.0, 4.4, -80.0), fov: 46 },
    { t: 0.14, pos: new THREE.Vector3(0.0, 2.3, 12.0), target: new THREE.Vector3(0.0, 6.2, -82.0), fov: 45 },
    { t: 0.27, pos: new THREE.Vector3(0.2, 15.2, -12.0), target: new THREE.Vector3(0.4, 16.2, -135.0), fov: 43 },
    { t: 0.38, pos: new THREE.Vector3(0.6, 23.0, -28.0), target: new THREE.Vector3(1.0, 18.4, -165.0), fov: 42 },
    { t: 0.54, pos: new THREE.Vector3(1.6, 20.8, -48.0), target: new THREE.Vector3(2.4, 18.8, -110.0), fov: 42 },
    { t: 0.72, pos: new THREE.Vector3(3.1, 18.2, -67.5), target: new THREE.Vector3(3.55, 17.5, -86.0), fov: 41 },
    { t: 0.82, pos: new THREE.Vector3(3.6, 16.65, -77.6), target: new THREE.Vector3(3.6, 16.45, -90.0), fov: 40 },
    { t: 0.875, pos: new THREE.Vector3(3.6, 16.55, -84.0), target: new THREE.Vector3(3.55, 16.3, -91.5), fov: 43 },
    { t: 0.94, pos: new THREE.Vector3(3.85, 16.44, -87.4), target: new THREE.Vector3(5.05, 16.05, -92.6), fov: 45 },
    { t: 1.0, pos: new THREE.Vector3(3.98, 16.38, -89.37), target: new THREE.Vector3(6.01, 15.85, -93.0), fov: 46 },
  ];

  const evaluateCamera = (
    t: number,
    outPos: THREE.Vector3,
    outTarget: THREE.Vector3,
  ): number => {
    const clamped = clamp01(t);
    for (let i = 0; i < keyframes.length - 1; i++) {
      const a = keyframes[i];
      const b = keyframes[i + 1];
      if (clamped <= b.t || i === keyframes.length - 2) {
        const span = Math.max(0.0001, b.t - a.t);
        const u = clamp01((clamped - a.t) / span);
        const eased = u * u * (3 - 2 * u);
        outPos.lerpVectors(a.pos, b.pos, eased);
        outTarget.lerpVectors(a.target, b.target, eased);
        return a.fov + (b.fov - a.fov) * eased;
      }
    }
    return 47;
  };

  // Clamped ~1–2° horizontal pointer parallax on desktop pointer devices only
  const canUsePointerParallax =
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let pointerTargetX = 0;
  let pointerTargetY = 0;
  let pointerCurrentX = 0;
  let pointerCurrentY = 0;

  const handlePointerMove = (event: PointerEvent) => {
    if (!canUsePointerParallax || event.pointerType !== "mouse") return;
    const rect = container.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    pointerTargetX = Math.max(-1, Math.min(1, nx));
    pointerTargetY = Math.max(-1, Math.min(1, ny));
  };

  const handlePointerLeave = () => {
    pointerTargetX = 0;
    pointerTargetY = 0;
  };

  if (canUsePointerParallax) {
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("blur", handlePointerLeave);
  }

  let progress = 0;
  let smoothedProgress = 0;
  let active = true;
  let rafId = 0;
  let currentAspect = initialWidth / initialHeight;

  const posVec = new THREE.Vector3();
  const targetVec = new THREE.Vector3();
  const carTan = new THREE.Vector3();
  const carPos = new THREE.Vector3();

  const renderFrame = (timeMs: number) => {
    const sec = timeMs * 0.001;
    skyMat.uniforms.uTime.value = sec;
    riverMat.uniforms.uTime.value = sec;

    for (const bc of bridgeCarGlints) {
      const u = ((bc.offset + sec * bc.speed) % 1 + 1) % 1;
      const tPos = bc.dir > 0 ? u : 1 - u;
      bc.mesh.position.x = -114 + tPos * 124;
    }

    smoothedProgress += (progress - smoothedProgress) * 0.32;
    const t = clamp01(smoothedProgress);

    pointerCurrentX += (pointerTargetX - pointerCurrentX) * 0.045;
    pointerCurrentY += (pointerTargetY - pointerCurrentY) * 0.045;

    let fov = evaluateCamera(t, posVec, targetVec);

    if (currentAspect < 0.72 && t > 0.87) {
      const roomBlend = clamp01((t - 0.87) / 0.13);
      fov += roomBlend * 9;
      posVec.z += roomBlend * 0.9;
      targetVec.x += roomBlend * 0.85;
    }

    if (Math.abs(camera.fov - fov) > 0.04) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    const parallaxScale = canUsePointerParallax ? 0.38 : 0;
    camera.position.set(
      posVec.x + pointerCurrentX * parallaxScale,
      posVec.y - pointerCurrentY * (parallaxScale * 0.25),
      posVec.z,
    );

    const lookDistance = posVec.distanceTo(targetVec);
    const maxLookYawOffset = Math.min(1.5, lookDistance * 0.025);
    camera.lookAt(
      targetVec.x + (canUsePointerParallax ? pointerCurrentX * maxLookYawOffset : 0),
      targetVec.y - (canUsePointerParallax ? pointerCurrentY * (maxLookYawOffset * 0.3) : 0),
      targetVec.z,
    );

    const thresholdProximity = Math.max(0, 1 - Math.abs(t - 0.875) / 0.045);
    renderer.toneMappingExposure = 1.15 + thresholdProximity * 0.14;

    // Smoothly follow intersection & right-turn vehicle routes
    for (const tr of trafficRunners) {
      let u = (tr.offset + sec * tr.cycleSpeed) % 1;
      if (tr.slowDownInTurn && u > 0.42 && u < 0.72) {
        // Gentle corner speed moderation inside turn without halting motion
        u -= (u - 0.42) * 0.14;
      }
      tr.curve.getPointAt(u, carPos);
      tr.curve.getTangentAt(u, carTan);
      tr.group.position.copy(carPos);
      tr.group.rotation.y = Math.atan2(carTan.x, carTan.z);
    }

    // Subtle natural pedestrian stride along sidewalks
    for (const ped of pedestrians) {
      if (!ped.walking) {
        ped.group.position.y = 0.22 + Math.sin(sec * 1.5 + ped.phaseOffset) * 0.004;
        continue;
      }
      const span = ped.maxCoord - ped.minCoord;
      const traveled =
        ((ped.startCoord - ped.minCoord + ped.dir * ped.speed * sec) % span +
          span) %
        span;
      const coord = ped.minCoord + traveled;
      if (ped.axis === "z") {
        ped.group.position.z = coord;
      } else {
        ped.group.position.x = coord;
      }
      const stride = Math.sin(sec * 4.4 + ped.phaseOffset);
      ped.leftLeg.rotation.x = stride * 0.36;
      ped.rightLeg.rotation.x = -stride * 0.36;
      ped.leftArm.rotation.x = -stride * 0.24;
      ped.rightArm.rotation.x = stride * 0.24;
    }

    studio.update(sec, t);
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
    currentAspect = w / h;
    camera.aspect = currentAspect;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    renderFrame(performance.now());
  };

  const onContextLost = (event: Event) => {
    event.preventDefault();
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
    if (!isReadyNotified) {
      isReadyNotified = true;
      renderFrame(now);
      options.onReady?.();
    }
    tick(now);
  });

  return {
    setProgress: (nextProgress: number) => {
      progress = clamp01(nextProgress);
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
        window.removeEventListener("pointermove", handlePointerMove);
        window.removeEventListener("blur", handlePointerLeave);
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
