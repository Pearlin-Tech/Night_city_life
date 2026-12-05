import * as THREE from "three";
import { buildSeatedPearlinCharacter } from "./pearlinCharacter";
import {
  buildDetailedBookshelf,
  buildErgonomicChair,
  buildLayeredBedAndCat,
  buildPlayStationMediaStation,
  buildPleatedCurtainMesh,
  buildSculpturalPlant,
  buildWorkstationAndCamera,
} from "./roomProps";
import {
  createBeddingWeaveTexture,
  createBotanicalLeafTexture,
  createCalicoFurTexture,
  createCurtainLinenTexture,
  createDeskMonitorTexture,
  createOakWoodTextures,
  createSportsCarPaintingTexture,
  createTVScreenTexture,
  createWallPlasterTexture,
  createWallSketchTexture,
  createWalnutWoodTexture,
  createWovenRugTextures,
} from "./roomTextures";

export type HotspotId =
  | "computer"
  | "camera"
  | "cat"
  | "tv"
  | "bookshelf"
  | "character";

export type RoomInteriorOptions = {
  maxAnisotropy?: number;
  /** Render the outer front apartment brick wall & mullions (standalone /room preview uses true; city hero building omits since exterior facade already exists). */
  includeFrontFacadeWall?: boolean;
  /** Cast shadows from the articulated desk SpotLight (true on /room; optional on / to save shadow-map passes). */
  enableDeskShadow?: boolean;
};

export type RoomInteriorHandle = {
  group: THREE.Group;
  interactiveTargets: THREE.Object3D[];
  setHighlightedHotspot: (id: HotspotId | null) => void;
  setTvPower: (on: boolean) => void;
  petCat: () => void;
  update: (sec: number, visitorPos?: THREE.Vector3) => void;
};

/**
 * Shared high-detail cozy bedroom/workspace builder used identically by both the standalone /room
 * preview route and the integrated 6th-floor apartment destination on /.
 */
export function buildCozyStudioInterior(
  track: <T extends { dispose: () => void }>(item: T) => T,
  options: RoomInteriorOptions = {},
): RoomInteriorHandle {
  const maxAniso = options.maxAnisotropy ?? 4;
  const includeFrontFacadeWall = options.includeFrontFacadeWall ?? true;
  const enableDeskShadow = options.enableDeskShadow ?? true;

  const roomGroup = new THREE.Group();

  // Balanced indirect + twilight interior illumination (warm amber practicals vs cool window fill)
  const roomBounceLight = new THREE.PointLight(0xe2c4a6, 3.2, 14, 1.05);
  roomBounceLight.position.set(-0.2, 2.75, -1.35);
  roomGroup.add(roomBounceLight);

  const windowScatterLight = new THREE.PointLight(0x76a2dc, 4.4, 9.5, 1.15);
  windowScatterLight.position.set(2.4, 1.95, -0.75);
  roomGroup.add(windowScatterLight);

  // Materials & compact procedural textures
  const oakTex = createOakWoodTextures();
  for (const t of [oakTex.map, oakTex.bumpMap]) {
    track(t);
    t.anisotropy = maxAniso;
    t.repeat.set(3.4, 3.8);
  }
  const oakFloorMat = track(
    new THREE.MeshStandardMaterial({
      map: oakTex.map,
      bumpMap: oakTex.bumpMap,
      bumpScale: 0.015,
      roughness: 0.56,
      metalness: 0.04,
    }),
  );

  const deskOakMap = track(oakTex.map.clone());
  deskOakMap.repeat.set(1, 1);
  deskOakMap.needsUpdate = true;
  const deskOakMat = track(
    new THREE.MeshStandardMaterial({
      map: deskOakMap,
      roughness: 0.5,
      metalness: 0.04,
    }),
  );

  const walnutTex = track(createWalnutWoodTexture());
  walnutTex.anisotropy = maxAniso;
  const walnutMat = track(
    new THREE.MeshStandardMaterial({
      map: walnutTex,
      roughness: 0.62,
      metalness: 0.05,
    }),
  );

  const plasterTex = track(createWallPlasterTexture());
  plasterTex.repeat.set(3, 2);
  const wallMat = track(
    new THREE.MeshStandardMaterial({
      map: plasterTex,
      roughness: 0.9,
      metalness: 0.02,
    }),
  );
  const ceilingMat = track(
    new THREE.MeshStandardMaterial({ color: 0x32302d, roughness: 0.92 }),
  );
  const baseboardMat = track(
    new THREE.MeshStandardMaterial({ color: 0x22201f, roughness: 0.75 }),
  );
  const bronzeWindowMat = track(
    new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.42, metalness: 0.68 }),
  );

  // Floor & Ceiling neatly bounded by left wall (-4.2) and right window wall (+3.16)
  const floor = new THREE.Mesh(
    track(new THREE.PlaneGeometry(7.36, 8.4)),
    oakFloorMat,
  );
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.x = -0.52;
  floor.receiveShadow = true;
  roomGroup.add(floor);

  const ceiling = new THREE.Mesh(
    track(new THREE.PlaneGeometry(7.36, 8.4)),
    ceilingMat,
  );
  ceiling.rotation.x = Math.PI * 0.5;
  ceiling.position.set(-0.52, 3.05, 0);
  roomGroup.add(ceiling);

  // Back Wall (-4.2) & Left Wall (-4.2)
  const backWall = new THREE.Mesh(
    track(new THREE.PlaneGeometry(7.36, 3.05)),
    wallMat,
  );
  backWall.position.set(-0.52, 1.525, -4.2);
  backWall.receiveShadow = true;
  roomGroup.add(backWall);

  const leftWall = new THREE.Mesh(
    track(new THREE.PlaneGeometry(8.4, 3.05)),
    wallMat,
  );
  leftWall.rotation.y = Math.PI * 0.5;
  leftWall.position.set(-4.2, 1.525, 0);
  leftWall.receiveShadow = true;
  roomGroup.add(leftWall);

  const baseBack = new THREE.Mesh(
    track(new THREE.BoxGeometry(7.36, 0.11, 0.03)),
    baseboardMat,
  );
  baseBack.position.set(-0.52, 0.055, -4.185);
  roomGroup.add(baseBack);

  const baseLeft = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.03, 0.11, 8.4)),
    baseboardMat,
  );
  baseLeft.position.set(-4.185, 0.055, 0);
  roomGroup.add(baseLeft);

  // Right Wall at x = +3.16 framing huge 3-Bay Architectural Picture Window
  const rwSegments: Array<[number, number, number, number]> = [
    [0.36, 0, 0.72, 8.4],
    [2.8, 0, 0.5, 8.4],
    [1.635, -3.675, 1.83, 1.05],
    [1.635, 2.925, 1.83, 2.55],
  ];
  for (const [sy, sz, sh, sd] of rwSegments) {
    const wallSeg = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.16, sh, sd)),
      wallMat,
    );
    wallSeg.position.set(3.16, sy, sz);
    wallSeg.receiveShadow = true;
    roomGroup.add(wallSeg);
  }

  const oakSill = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.24, 0.045, 4.92)),
    deskOakMat,
  );
  oakSill.position.set(3.12, 0.73, -0.75);
  roomGroup.add(oakSill);

  for (const mz of [-3.12, -1.52, 0.04, 1.62]) {
    const mullion = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.08, 1.83, 0.065)),
      bronzeWindowMat,
    );
    mullion.position.set(3.16, 1.635, mz);
    roomGroup.add(mullion);
  }
  for (const my of [0.75, 2.52]) {
    const bar = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.08, 0.065, 4.82)),
      bronzeWindowMat,
    );
    bar.position.set(3.16, my, -0.75);
    roomGroup.add(bar);
  }

  const rightWindowGlass = new THREE.Mesh(
    track(new THREE.PlaneGeometry(4.78, 1.78)),
    track(
      new THREE.MeshPhysicalMaterial({
        color: 0xaac4e8,
        roughness: 0.08,
        metalness: 0.05,
        transparent: true,
        opacity: 0.11,
        depthWrite: false,
      }),
    ),
  );
  rightWindowGlass.rotation.y = -Math.PI * 0.5;
  rightWindowGlass.position.set(3.16, 1.635, -0.75);
  roomGroup.add(rightWindowGlass);

  const curtainRod = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.015, 0.015, 5.45, 10)),
    bronzeWindowMat,
  );
  curtainRod.rotation.x = Math.PI * 0.5;
  curtainRod.position.set(3.0, 2.7, -0.75);
  roomGroup.add(curtainRod);

  const curtainTex = track(createCurtainLinenTexture());
  for (const cz of [-2.82, 1.38]) {
    const drape = buildPleatedCurtainMesh(track, 0.72, 2.66, curtainTex);
    drape.rotation.y = -Math.PI * 0.5;
    drape.position.set(3.0, 1.35, cz);
    roomGroup.add(drape);
  }

  // Optional outer front window facade wall (only needed when viewing /room standalone)
  if (includeFrontFacadeWall) {
    const exteriorBrickMat = track(
      new THREE.MeshStandardMaterial({ color: 0x262126, roughness: 0.88 }),
    );
    const entrySegments: Array<[number, number, number, number]> = [
      [-0.52, 0.36, 7.36, 0.72],
      [-0.52, 2.75, 7.36, 0.6],
      [-2.75, 1.585, 2.9, 1.73],
      [2.42, 1.585, 1.48, 1.73],
    ];
    for (const [ex, ey, ew, eh] of entrySegments) {
      const seg = new THREE.Mesh(
        track(new THREE.BoxGeometry(ew, eh, 0.28)),
        exteriorBrickMat,
      );
      seg.position.set(ex, ey, 4.2);
      roomGroup.add(seg);
    }
    const entrySill = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.2, 0.07, 0.42)),
      bronzeWindowMat,
    );
    entrySill.position.set(0.2, 0.72, 4.24);
    roomGroup.add(entrySill);

    for (const [px, width] of [
      [-1.26, 0.075],
      [1.68, 0.075],
      [-0.34, 0.06],
    ] as const) {
      const post = new THREE.Mesh(
        track(new THREE.BoxGeometry(width, 1.74, 0.12)),
        bronzeWindowMat,
      );
      post.position.set(px, 1.59, 4.2);
      roomGroup.add(post);
    }
  }

  // Pleated sheer entry drapes on inside of front entry wall
  for (const cx of [-0.96, 1.44]) {
    const entryDrape = buildPleatedCurtainMesh(track, 0.68, 2.66, curtainTex);
    entryDrape.position.set(cx, 1.36, 4.02);
    roomGroup.add(entryDrape);
  }

  // Seamless Oatmeal Wool Area Rug
  const rugTex = createWovenRugTextures();
  for (const t of [rugTex.map, rugTex.bumpMap]) {
    track(t);
    t.repeat.set(3, 3);
  }
  const rugMesh = new THREE.Mesh(
    track(new THREE.BoxGeometry(4.5, 0.016, 4.2)),
    track(
      new THREE.MeshStandardMaterial({
        map: rugTex.map,
        bumpMap: rugTex.bumpMap,
        bumpScale: 0.012,
        roughness: 0.94,
      }),
    ),
  );
  rugMesh.position.set(-0.3, 0.008, -1.75);
  rugMesh.receiveShadow = true;
  roomGroup.add(rugMesh);

  // Back Wall: Bookcase, Queen Bed + Calico Cat, AC, Sports Car Painting, Gallery Prints, Lamp, Plants
  const leafTex = track(createBotanicalLeafTexture());
  const foliageMat = track(
    new THREE.MeshStandardMaterial({
      map: leafTex,
      transparent: true,
      alphaTest: 0.45,
      roughness: 0.65,
      side: THREE.DoubleSide,
    }),
  );

  const smallSketchA = track(createWallSketchTexture(0));
  const smallSketchB = track(createWallSketchTexture(1));
  const smallSketchC = track(createWallSketchTexture(2));

  const bookshelf = buildDetailedBookshelf(track, walnutMat, foliageMat, smallSketchB);
  bookshelf.group.position.set(-3.36, 0, -3.96);
  roomGroup.add(bookshelf.group);

  const duvetTex = track(createBeddingWeaveTexture([52, 58, 66], 612));
  duvetTex.repeat.set(3, 3);
  const sheetTex = track(createBeddingWeaveTexture([175, 178, 184], 881));
  sheetTex.repeat.set(2, 2);
  const calicoTex = track(createCalicoFurTexture());

  const bedWithCat = buildLayeredBedAndCat(
    track,
    walnutMat,
    duvetTex,
    sheetTex,
    calicoTex,
  );
  bedWithCat.group.position.set(-1.18, 0, -3.02);
  roomGroup.add(bedWithCat.group);

  const acWhiteMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd4d2cd, roughness: 0.48 }),
  );
  const acBody = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.12, 0.28, 0.22)),
    acWhiteMat,
  );
  acBody.position.set(-1.18, 2.66, -4.08);
  roomGroup.add(acBody);
  const acLouver = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.98, 0.03, 0.02)),
    bronzeWindowMat,
  );
  acLouver.position.set(-1.18, 2.55, -3.97);
  roomGroup.add(acLouver);

  const frameBlackMat = track(
    new THREE.MeshStandardMaterial({ color: 0x12141a, roughness: 0.45, metalness: 0.2 }),
  );
  const carArtGroup = new THREE.Group();
  carArtGroup.position.set(-1.18, 1.72, -4.16);
  const carFrame = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.66, 0.96, 0.04)),
    frameBlackMat,
  );
  carArtGroup.add(carFrame);

  const carPaintTex = track(createSportsCarPaintingTexture());
  const carPainting = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.56, 0.86)),
    track(
      new THREE.MeshStandardMaterial({
        map: carPaintTex,
        emissiveMap: carPaintTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.16,
        roughness: 0.68,
      }),
    ),
  );
  carPainting.position.z = 0.022;
  carArtGroup.add(carPainting);
  roomGroup.add(carArtGroup);

  const wallPrints: Array<[number, number, number, number, THREE.Texture]> = [
    [-2.26, 1.98, 0.36, 0.44, smallSketchA],
    [-2.28, 1.44, 0.26, 0.32, smallSketchC],
    [-0.1, 1.96, 0.34, 0.38, smallSketchB],
    [-0.12, 1.48, 0.28, 0.32, smallSketchA],
    [0.32, 1.5, 0.28, 0.34, smallSketchC],
    [0.98, 1.98, 0.36, 0.44, smallSketchB],
  ];
  for (const [px, py, pw, ph, ptex] of wallPrints) {
    const f = new THREE.Mesh(
      track(new THREE.BoxGeometry(pw + 0.03, ph + 0.03, 0.02)),
      frameBlackMat,
    );
    f.position.set(px, py, -4.18);
    roomGroup.add(f);
    const p = new THREE.Mesh(
      track(new THREE.PlaneGeometry(pw, ph)),
      track(new THREE.MeshStandardMaterial({ map: ptex, roughness: 0.85 })),
    );
    p.position.set(px, py, -4.168);
    roomGroup.add(p);
  }

  const nightStand = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.5, 0.54, 0.44)),
    walnutMat,
  );
  nightStand.position.set(0.14, 0.27, -3.9);
  nightStand.receiveShadow = true;
  roomGroup.add(nightStand);

  const lampLinenMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf4dcaf,
      emissive: new THREE.Color(0xffb45c),
      emissiveIntensity: 1.05,
      roughness: 0.78,
    }),
  );
  const bedLampBase = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.055, 0.075, 0.14, 14)),
    track(new THREE.MeshStandardMaterial({ color: 0xb9ae9f, roughness: 0.75 })),
  );
  bedLampBase.position.set(0.14, 0.61, -3.9);
  roomGroup.add(bedLampBase);

  const bedLampShade = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.11, 0.15, 0.21, 18)),
    lampLinenMat,
  );
  bedLampShade.position.set(0.14, 0.77, -3.9);
  roomGroup.add(bedLampShade);

  const bedWarmLight = new THREE.PointLight(0xffa952, 7.6, 8.2, 1.25);
  bedWarmLight.position.set(0.14, 0.96, -3.55);
  roomGroup.add(bedWarmLight);

  const backCornerPlant = buildSculpturalPlant(track, foliageMat, 0x7d766e, 0.92);
  backCornerPlant.position.set(1.08, 0, -3.72);
  roomGroup.add(backCornerPlant);

  const hangingShelf = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.45, 0.03, 0.34)),
    walnutMat,
  );
  hangingShelf.position.set(0.88, 2.38, -4.02);
  roomGroup.add(hangingShelf);

  const shelfPot = buildSculpturalPlant(track, foliageMat, 0x3b4048, 0.52);
  shelfPot.position.set(0.88, 2.395, -4.0);
  roomGroup.add(shelfPot);

  const stringBulbGeo = track(new THREE.SphereGeometry(0.022, 8, 8));
  const stringBulbMat = track(new THREE.MeshBasicMaterial({ color: 0xffd592 }));
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const sx = -2.4 + t * 2.45;
    const sy = 2.68 - Math.sin(t * Math.PI) * 0.14;
    const bulb = new THREE.Mesh(stringBulbGeo, stringBulbMat);
    bulb.position.set(sx, sy, -4.14);
    roomGroup.add(bulb);
  }

  // Left Wall: PlayStation 5 + DualSense + 50" OLED TV Media Station
  const tvTex = track(createTVScreenTexture());
  const psStation = buildPlayStationMediaStation(track, walnutMat, tvTex);
  psStation.group.rotation.y = Math.PI * 0.5;
  psStation.group.position.set(-3.84, 0, -1.75);
  roomGroup.add(psStation.group);

  const tvAmbientBounce = new THREE.PointLight(0x6da2f0, 4.6, 6.2, 1.3);
  tvAmbientBounce.position.set(-3.1, 1.15, -1.75);
  roomGroup.add(tvAmbientBounce);

  const leftPosterFrame = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.025, 0.56, 0.44)),
    frameBlackMat,
  );
  leftPosterFrame.position.set(-4.18, 1.62, -0.2);
  roomGroup.add(leftPosterFrame);
  const leftPosterImg = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.39, 0.51)),
    track(new THREE.MeshStandardMaterial({ map: smallSketchA, roughness: 0.82 })),
  );
  leftPosterImg.rotation.y = Math.PI * 0.5;
  leftPosterImg.position.set(-4.165, 1.62, -0.2);
  roomGroup.add(leftPosterImg);

  // Right Window Workstation + Seated Pearlin Likeness Character + DSLR Camera
  const monitorTex = track(createDeskMonitorTexture());
  const workstation = buildWorkstationAndCamera(track, deskOakMat, monitorTex);
  workstation.group.position.set(2.38, 0, -0.78);
  workstation.deskLampLight.intensity = 17.5;
  workstation.deskLampLight.castShadow = enableDeskShadow;
  roomGroup.add(workstation.group);

  const screenGlowLight = new THREE.PointLight(0x90b9f4, 3.0, 3.5, 1.5);
  screenGlowLight.position.set(2.38, 1.1, -0.76);
  roomGroup.add(screenGlowLight);

  const chairGroup = buildErgonomicChair(track);
  chairGroup.position.set(1.7, 0, -0.78);
  chairGroup.rotation.y = Math.PI * 0.4;
  roomGroup.add(chairGroup);

  const pearlin = buildSeatedPearlinCharacter(track);
  pearlin.group.position.set(1.7, 0, -0.78);
  pearlin.group.rotation.y = Math.PI * 0.4;
  roomGroup.add(pearlin.group);

  // Foreground Right Lounge Corner: Bird-of-Paradise + Tripod Floor Lamp + Accent Armchair
  const fgPlant = buildSculpturalPlant(track, foliageMat, 0x393c42, 1.25);
  fgPlant.position.set(2.68, 0, 1.38);
  roomGroup.add(fgPlant);

  const tripodGroup = new THREE.Group();
  tripodGroup.position.set(2.58, 0, 2.42);
  const legGeo = track(new THREE.CylinderGeometry(0.018, 0.012, 1.48, 10));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const leg = new THREE.Mesh(legGeo, walnutMat);
    leg.position.set(Math.cos(a) * 0.16, 0.72, Math.sin(a) * 0.16);
    leg.rotation.z = Math.cos(a) * 0.16;
    leg.rotation.x = -Math.sin(a) * 0.16;
    tripodGroup.add(leg);
  }
  const tripodShade = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.22, 0.26, 0.34, 24)),
    lampLinenMat,
  );
  tripodShade.position.y = 1.54;
  tripodGroup.add(tripodShade);
  roomGroup.add(tripodGroup);

  const tripodWarmLight = new THREE.PointLight(0xffb463, 7.8, 8.6, 1.25);
  tripodWarmLight.position.set(2.48, 1.52, 2.38);
  roomGroup.add(tripodWarmLight);

  const chairBlueMat = track(
    new THREE.MeshStandardMaterial({ color: 0x263547, roughness: 0.88 }),
  );
  const pillowOchreMat = track(
    new THREE.MeshStandardMaterial({ color: 0xba8037, roughness: 0.84 }),
  );
  const loungeChair = new THREE.Group();
  loungeChair.position.set(1.65, 0, 2.86);
  loungeChair.rotation.y = -2.25;

  const loungeSeat = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.76, 0.24, 0.76)),
    chairBlueMat,
  );
  loungeSeat.position.y = 0.32;
  loungeChair.add(loungeSeat);

  const loungeBack = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.76, 0.62, 0.16)),
    chairBlueMat,
  );
  loungeBack.position.set(0, 0.62, -0.32);
  loungeBack.rotation.x = -0.14;
  loungeChair.add(loungeBack);

  const loungePillow = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.2, 14, 12)),
    pillowOchreMat,
  );
  loungePillow.scale.set(1.1, 0.95, 0.42);
  loungePillow.position.set(-0.08, 0.56, -0.15);
  loungePillow.rotation.x = -0.25;
  loungeChair.add(loungePillow);
  roomGroup.add(loungeChair);

  // Tag each interactable object group strictly once for fast targeted raycasting
  const tagHotspot = (objs: THREE.Object3D[], id: HotspotId) => {
    for (const o of objs) {
      o.userData.hotspotId = id;
    }
    return objs;
  };

  const interactiveTargets = [
    ...tagHotspot(workstation.computerTargets, "computer"),
    ...tagHotspot(workstation.cameraTargets, "camera"),
    ...tagHotspot(bedWithCat.catTargets, "cat"),
    ...tagHotspot(psStation.tvTargets, "tv"),
    ...tagHotspot(bookshelf.bookshelfTargets, "bookshelf"),
    ...tagHotspot(pearlin.characterTargets, "character"),
  ];

  const setHighlightedHotspot = (activeId: HotspotId | null) => {
    workstation.monitorScreenMat.emissiveIntensity =
      activeId === "computer" ? 1.06 : 0.78;
    workstation.setCameraHighlight(activeId === "camera");
    bedWithCat.setCatHighlight(activeId === "cat");
    psStation.setTvHighlight(activeId === "tv");
    bookshelf.setBookshelfHighlight(activeId === "bookshelf");
    pearlin.setHighlighted(activeId === "character");
  };

  return {
    group: roomGroup,
    interactiveTargets,
    setHighlightedHotspot,
    setTvPower: (on: boolean) => {
      psStation.setTvPower(on);
      tvAmbientBounce.intensity = on ? 4.4 : 0;
    },
    petCat: () => {
      bedWithCat.triggerPet();
    },
    update: (sec: number, visitorPos?: THREE.Vector3) => {
      pearlin.update(sec);
      // Cat world position sits at (-0.9, 0.55, -2.84)
      const yawOffset = visitorPos
        ? Math.atan2(visitorPos.x - -0.9, visitorPos.z - -2.84)
        : 0;
      bedWithCat.updateCat(sec, yawOffset);
    },
  };
}
