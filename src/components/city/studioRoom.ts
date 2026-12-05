import * as THREE from "three";
import {
  type FacadeTextures,
  createMonitorUITexture,
  createWallArtTexture,
  createWoodPlankTexture,
} from "./cityTextures";

export const TARGET_WINDOW_CENTER = new THREE.Vector3(0.6, 16.6, -84.0);

export type StudioRoomHandle = {
  group: THREE.Group;
  windowBeacon: THREE.Sprite;
  entryBloomSprite: THREE.Sprite;
  update: (sec: number, progress: number) => void;
};

function createAmbientHaloTexture(
  inner: string,
  mid: string,
  outer: string,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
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

/**
 * Generates crisp pleated cream curtain cloth texture so curtains have rich textile folds.
 */
function createPleatedCurtainTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    for (let x = 0; x < 256; x++) {
      const fold = 0.5 + 0.5 * Math.sin((x / 256) * Math.PI * 10);
      const v = Math.floor(178 + fold * 52);
      ctx.fillStyle = `rgb(${v}, ${Math.floor(v * 0.94)}, ${Math.floor(v * 0.85)})`;
      ctx.fillRect(x, 0, 1, 512);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates an alpha-cutout pointed botanical leaf blade texture so indoor plant fronds look natural.
 */
function createLeafBladeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, 128, 256);
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, "#4c8052");
    grad.addColorStop(0.55, "#36633e");
    grad.addColorStop(1, "#224529");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(64, 10);
    ctx.bezierCurveTo(118, 72, 112, 198, 64, 246);
    ctx.bezierCurveTo(16, 198, 10, 72, 64, 10);
    ctx.closePath();
    ctx.fill();

    // Central leaf vein highlight
    ctx.strokeStyle = "rgba(130, 185, 130, 0.4)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(64, 22);
    ctx.lineTo(64, 244);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the 11-story residential brick building with a true 3D hollow 6th-floor window
 * opening at (0.6, 16.6, -84.0), backed seamlessly by the cozy bedroom/workspace with
 * the large NYC skyline/river picture window framed directly behind the desk.
 */
export function buildResidentialTargetAndStudio(
  facadeTextures: FacadeTextures,
  track: <T extends { dispose: () => void }>(item: T) => T,
): StudioRoomHandle {
  const group = new THREE.Group();

  const bCenterX = 0.6;
  const bWidth = 18;
  const bHeight = 32;
  const bDepth = 13.5;
  const frontZ = -84.0;

  const winW = 4.6;
  const winH = 2.8;
  const winLeft = bCenterX - winW * 0.5;
  const winRight = bCenterX + winW * 0.5;
  const winBottom = 16.6 - winH * 0.5;
  const winTop = 16.6 + winH * 0.5;
  const leftEdge = bCenterX - bWidth * 0.5;
  const rightEdge = bCenterX + bWidth * 0.5;

  const brickMat = track(
    new THREE.MeshStandardMaterial({
      map: facadeTextures.map,
      roughnessMap: facadeTextures.roughnessMap,
      bumpMap: facadeTextures.bumpMap,
      bumpScale: 0.08,
      emissiveMap: facadeTextures.emissiveMap,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.72,
      roughness: 0.9,
      metalness: 0.08,
    }),
  );

  const addFacadePanel = (
    x1: number,
    x2: number,
    y1: number,
    y2: number,
    z: number,
  ) => {
    const w = x2 - x1;
    const h = y2 - y1;
    const geo = track(new THREE.PlaneGeometry(w, h));
    const uvs = geo.attributes.uv;
    for (let i = 0; i < uvs.count; i++) {
      const u = uvs.getX(i);
      const v = uvs.getY(i);
      const worldX = x1 + u * w;
      const worldY = y1 + v * h;
      uvs.setXY(i, (worldX - leftEdge) / 11.5, worldY / 17.5);
    }
    const mesh = new THREE.Mesh(geo, brickMat);
    mesh.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, z);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    group.add(mesh);
  };

  addFacadePanel(leftEdge, rightEdge, winTop, bHeight, frontZ);
  addFacadePanel(leftEdge, rightEdge, 0, winBottom, frontZ);
  addFacadePanel(leftEdge, winLeft, winBottom, winTop, frontZ);
  addFacadePanel(winRight, rightEdge, winBottom, winTop, frontZ);

  const sideMat = track(
    new THREE.MeshStandardMaterial({
      map: facadeTextures.map,
      roughnessMap: facadeTextures.roughnessMap,
      bumpMap: facadeTextures.bumpMap,
      bumpScale: 0.06,
      emissiveMap: facadeTextures.emissiveMap,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.4,
      roughness: 0.9,
    }),
  );
  const leftSide = new THREE.Mesh(
    track(new THREE.PlaneGeometry(bDepth, bHeight)),
    sideMat,
  );
  leftSide.position.set(leftEdge, bHeight * 0.5, frontZ - bDepth * 0.5);
  leftSide.rotation.y = -Math.PI * 0.5;
  leftSide.receiveShadow = true;
  group.add(leftSide);

  const stoneBandMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b4454,
      roughness: 0.84,
      metalness: 0.08,
    }),
  );
  // Structural vertical stone pilasters & horizontal beltcourses giving true shadow relief
  for (const px of [leftEdge + 0.35, -3.5, 4.7, rightEdge - 0.35]) {
    const pilaster = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.55, bHeight, 0.32)),
      stoneBandMat,
    );
    pilaster.position.set(px, bHeight * 0.5, frontZ + 0.14);
    pilaster.castShadow = true;
    pilaster.receiveShadow = true;
    group.add(pilaster);
  }
  for (const ly of [4.4, 14.9, 24.5]) {
    const belt = new THREE.Mesh(
      track(new THREE.BoxGeometry(bWidth + 0.3, 0.32, 0.36)),
      stoneBandMat,
    );
    belt.position.set(bCenterX, ly, frontZ + 0.16);
    belt.castShadow = true;
    group.add(belt);
  }

  // Wrought-iron Juliet balconies on neighboring units flanking the hero building
  const ironBalconyMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x151b26,
      roughness: 0.45,
      metalness: 0.65,
    }),
  );
  for (const bx of [-5.2, 6.4]) {
    for (const by of [10.8, 20.6]) {
      const slab = new THREE.Mesh(
        track(new THREE.BoxGeometry(3.4, 0.14, 0.72)),
        stoneBandMat,
      );
      slab.position.set(bx, by, frontZ + 0.36);
      group.add(slab);
      const railTop = new THREE.Mesh(
        track(new THREE.BoxGeometry(3.4, 0.06, 0.06)),
        ironBalconyMat,
      );
      railTop.position.set(bx, by + 0.82, frontZ + 0.68);
      group.add(railTop);
      for (let p = -1.5; p <= 1.5; p += 0.38) {
        const picket = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.04, 0.78, 0.04)),
          ironBalconyMat,
        );
        picket.position.set(bx + p, by + 0.44, frontZ + 0.68);
        group.add(picket);
      }
    }
  }

  const roofTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x262f3e,
      roughness: 0.8,
      metalness: 0.22,
    }),
  );
  const cornice = new THREE.Mesh(
    track(new THREE.BoxGeometry(bWidth + 0.9, 0.95, bDepth + 0.6)),
    roofTrimMat,
  );
  cornice.position.set(bCenterX, bHeight + 0.45, frontZ - bDepth * 0.5);
  group.add(cornice);

  // Rooftop mechanical bulkhead + NYC cedar water tower atop left-rear roof
  const bulkhead = new THREE.Mesh(
    track(new THREE.BoxGeometry(6.8, 3.2, 5.2)),
    stoneBandMat,
  );
  bulkhead.position.set(bCenterX + 4.5, bHeight + 2.0, frontZ - 5.2);
  group.add(bulkhead);
  const tankStand = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.15, 1.45, 2.2, 8)),
    ironBalconyMat,
  );
  tankStand.position.set(bCenterX - 6.2, bHeight + 1.5, frontZ - 4.2);
  group.add(tankStand);
  const waterTank = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.4, 1.4, 2.5, 16)),
    track(new THREE.MeshStandardMaterial({ color: 0x3b2f2a, roughness: 0.88 })),
  );
  waterTank.position.set(bCenterX - 6.2, bHeight + 3.7, frontZ - 4.2);
  group.add(waterTank);
  const tankCap = new THREE.Mesh(
    track(new THREE.ConeGeometry(1.55, 1.0, 16)),
    roofTrimMat,
  );
  tankCap.position.set(bCenterX - 6.2, bHeight + 5.4, frontZ - 4.2);
  group.add(tankCap);

  // Exterior sill, lintel, jambs & crisp outer mullions
  const trimDarkMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x111722,
      roughness: 0.48,
      metalness: 0.35,
    }),
  );
  const sillMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x4b5d7a,
      roughness: 0.78,
    }),
  );
  const windowSill = new THREE.Mesh(
    track(new THREE.BoxGeometry(winW + 0.45, 0.22, 0.52)),
    sillMat,
  );
  windowSill.position.set(bCenterX, winBottom - 0.08, frontZ - 0.14);
  group.add(windowSill);

  const windowLintel = new THREE.Mesh(
    track(new THREE.BoxGeometry(winW + 0.42, 0.28, 0.48)),
    sillMat,
  );
  windowLintel.position.set(bCenterX, winTop + 0.1, frontZ - 0.14);
  group.add(windowLintel);

  const jambW = 0.14;
  const topFrame = new THREE.Mesh(
    track(new THREE.BoxGeometry(winW, jambW, 0.42)),
    trimDarkMat,
  );
  topFrame.position.set(bCenterX, winTop - jambW * 0.5, frontZ - 0.2);
  group.add(topFrame);

  const bottomFrame = new THREE.Mesh(
    track(new THREE.BoxGeometry(winW, jambW, 0.42)),
    trimDarkMat,
  );
  bottomFrame.position.set(bCenterX, winBottom + jambW * 0.5, frontZ - 0.2);
  group.add(bottomFrame);

  for (const fx of [winLeft + jambW * 0.5, winRight - jambW * 0.5]) {
    const sideFrame = new THREE.Mesh(
      track(new THREE.BoxGeometry(jambW, winH, 0.42)),
      trimDarkMat,
    );
    sideFrame.position.set(fx, 16.6, frontZ - 0.2);
    group.add(sideFrame);
  }

  for (const offset of [-1.42, 1.42]) {
    const mullion = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.08, winH - jambW * 2, 0.16)),
      trimDarkMat,
    );
    mullion.position.set(bCenterX + offset, 16.6, frontZ - 0.18);
    group.add(mullion);
  }

  // Pleated parted cream curtains at entry window
  const curtainTex = track(createPleatedCurtainTexture());
  const curtainMat = track(
    new THREE.MeshStandardMaterial({
      map: curtainTex,
      emissive: 0x3b2614,
      emissiveIntensity: 0.45,
      roughness: 0.9,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    }),
  );
  for (const sideSign of [-1, 1]) {
    const curtain = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.86, winH - 0.15)),
      curtainMat,
    );
    curtain.position.set(
      bCenterX + sideSign * (winW * 0.5 - 0.48),
      16.6,
      frontZ - 0.36,
    );
    group.add(curtain);
  }

  const haloTex = track(
    createAmbientHaloTexture(
      "rgba(255, 214, 148, 0.85)",
      "rgba(245, 174, 84, 0.32)",
      "rgba(245, 174, 84, 0)",
    ),
  );
  const windowBeacon = new THREE.Sprite(
    track(
      new THREE.SpriteMaterial({
        map: haloTex,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  windowBeacon.position.set(bCenterX, 16.6, frontZ + 0.35);
  windowBeacon.scale.set(6.8, 4.4, 1);
  group.add(windowBeacon);

  const entryBloomSprite = new THREE.Sprite(
    track(
      new THREE.SpriteMaterial({
        map: haloTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  entryBloomSprite.position.set(bCenterX, 16.6, frontZ - 0.65);
  entryBloomSprite.scale.set(12, 9, 1);
  group.add(entryBloomSprite);

  // =========================================================================
  // COZY BEDROOM / WORKSPACE INTERIOR BEHIND THE WINDOW (z = -84.2 to -96.2)
  // Centered framing places large NYC/river picture window + desk center-right
  // and bookcase, bed, bedside lamp, string lights & art center-left so BOTH
  // desktop & mobile see a rich lived-in scene immediately on entry!
  // =========================================================================
  const roomGroup = new THREE.Group();
  const floorY = 14.3;
  const ceilingY = 19.6;
  const wallLeftX = -5.4;
  const wallRightX = 5.6;
  const roomFrontZ = -84.2;
  const roomBackZ = -96.2;
  const roomW = wallRightX - wallLeftX;
  const roomD = roomFrontZ - roomBackZ;
  const roomCenterX = (wallLeftX + wallRightX) * 0.5;
  const roomCenterZ = (roomFrontZ + roomBackZ) * 0.5;

  const woodTex = track(createWoodPlankTexture());
  woodTex.repeat.set(3.5, 4);
  const floorMat = track(
    new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.6,
      metalness: 0.05,
    }),
  );
  const roomFloor = new THREE.Mesh(
    track(new THREE.PlaneGeometry(roomW, roomD)),
    floorMat,
  );
  roomFloor.rotation.x = -Math.PI * 0.5;
  roomFloor.position.set(roomCenterX, floorY, roomCenterZ);
  roomGroup.add(roomFloor);

  const plasterMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x453930,
      roughness: 0.9,
      metalness: 0.02,
    }),
  );
  const ceilingMat = track(
    new THREE.MeshStandardMaterial({ color: 0x2e2620, roughness: 0.92 }),
  );
  const ceiling = new THREE.Mesh(
    track(new THREE.PlaneGeometry(roomW, roomD)),
    ceilingMat,
  );
  ceiling.rotation.x = Math.PI * 0.5;
  ceiling.position.set(roomCenterX, ceilingY, roomCenterZ);
  roomGroup.add(ceiling);

  // Left solid bedroom wall
  const leftWall = new THREE.Mesh(
    track(new THREE.PlaneGeometry(roomD, ceilingY - floorY)),
    plasterMat,
  );
  leftWall.rotation.y = Math.PI * 0.5;
  leftWall.position.set(wallLeftX, (floorY + ceilingY) * 0.5, roomCenterZ);
  roomGroup.add(leftWall);

  // Back wall spans LEFT solid wall (wallLeftX -> +0.1) + RIGHT OPEN PICTURE WINDOW (+0.1 -> wallRightX)
  // overlooking the live NYC skyline & shimmering river!
  const backWinLeftX = -0.1;
  const backWinRightX = 5.2;
  const backWinBottomY = floorY + 1.1;
  const backWinTopY = ceilingY - 0.95;

  const backLeftWall = new THREE.Mesh(
    track(new THREE.PlaneGeometry(backWinLeftX - wallLeftX, ceilingY - floorY)),
    plasterMat,
  );
  backLeftWall.position.set(
    (wallLeftX + backWinLeftX) * 0.5,
    (floorY + ceilingY) * 0.5,
    roomBackZ,
  );
  roomGroup.add(backLeftWall);

  // Spandrel below & header above back-right panoramic skyline window
  const backWinSpandrel = new THREE.Mesh(
    track(new THREE.BoxGeometry(wallRightX - backWinLeftX, backWinBottomY - floorY, 0.24)),
    plasterMat,
  );
  backWinSpandrel.position.set(
    (backWinLeftX + wallRightX) * 0.5,
    (floorY + backWinBottomY) * 0.5,
    roomBackZ,
  );
  roomGroup.add(backWinSpandrel);

  const backWinHeader = new THREE.Mesh(
    track(new THREE.BoxGeometry(wallRightX - backWinLeftX, ceilingY - backWinTopY, 0.24)),
    plasterMat,
  );
  backWinHeader.position.set(
    (backWinLeftX + wallRightX) * 0.5,
    (backWinTopY + ceilingY) * 0.5,
    roomBackZ,
  );
  roomGroup.add(backWinHeader);

  // Right corner wall (extends open corner window + solid front pillar)
  const rightSpandrelBottom = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.25, 1.15, roomD)),
    plasterMat,
  );
  rightSpandrelBottom.position.set(wallRightX, floorY + 0.575, roomCenterZ);
  roomGroup.add(rightSpandrelBottom);

  const rightHeaderTop = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.25, 1.15, roomD)),
    plasterMat,
  );
  rightHeaderTop.position.set(wallRightX, ceilingY - 0.575, roomCenterZ);
  roomGroup.add(rightHeaderTop);

  // Mullions framing both back & right corner skyline-river picture windows
  const backWinH = backWinTopY - backWinBottomY;
  const backWinMidY = (backWinBottomY + backWinTopY) * 0.5;
  for (const mx of [backWinLeftX, 1.65, 3.4, backWinRightX]) {
    const mullion = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.11, backWinH, 0.14)),
      trimDarkMat,
    );
    mullion.position.set(mx, backWinMidY, roomBackZ);
    roomGroup.add(mullion);
  }
  const backTransom = new THREE.Mesh(
    track(new THREE.BoxGeometry(backWinRightX - backWinLeftX, 0.08, 0.12)),
    trimDarkMat,
  );
  backTransom.position.set(
    (backWinLeftX + backWinRightX) * 0.5,
    backWinMidY + 0.32,
    roomBackZ,
  );
  roomGroup.add(backTransom);

  // Pleated cream curtains flanking back skyline window
  for (const cx of [backWinLeftX + 0.38, backWinRightX - 0.15]) {
    const drape = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.85, backWinH + 0.2)),
      curtainMat,
    );
    drape.position.set(cx, backWinMidY, roomBackZ + 0.18);
    roomGroup.add(drape);
  }

  // Woven area rug across floor center
  const rug = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.6, 0.04, 5.2)),
    track(new THREE.MeshStandardMaterial({ color: 0x675e55, roughness: 0.96 })),
  );
  rug.position.set(0.3, floorY + 0.02, -92.0);
  roomGroup.add(rug);

  const oakMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x825739,
      roughness: 0.58,
      metalness: 0.05,
    }),
  );
  const charcoalMetalMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1a1e26,
      roughness: 0.45,
      metalness: 0.4,
    }),
  );

  // =========================================================================
  // BEDROOM + BOOKCASE + ARTWORK (LEFT-BACK ZONE x = -5.0..-0.4, VISIBLE ON DESKTOP & MOBILE)
  // =========================================================================
  const bedBase = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.9, 0.42, 4.1)),
    oakMat,
  );
  bedBase.position.set(-3.6, floorY + 0.21, -93.6);
  roomGroup.add(bedBase);

  const headboard = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.9, 1.35, 0.18)),
    oakMat,
  );
  headboard.position.set(-3.6, floorY + 0.85, -95.6);
  roomGroup.add(headboard);

  const comforter = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.85, 0.36, 3.55)),
    track(new THREE.MeshStandardMaterial({ color: 0x3b4d66, roughness: 0.88 })),
  );
  comforter.position.set(-3.6, floorY + 0.56, -93.35);
  roomGroup.add(comforter);

  const pillowMat = track(
    new THREE.MeshStandardMaterial({ color: 0xdad3c7, roughness: 0.85 }),
  );
  for (const px of [-4.2, -3.0]) {
    const pillow = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.95, 0.22, 0.64)),
      pillowMat,
    );
    pillow.position.set(px, floorY + 0.68, -95.0);
    pillow.rotation.x = 0.14;
    roomGroup.add(pillow);
  }

  // Open-frame Oak Bookcase at x = -1.15 with visible shelves & rows of colorful book spines
  const bookcaseX = -1.15;
  const bookcaseW = 1.75;
  const bookcaseH = 2.85;
  const bookcaseD = 0.52;
  const bookcaseZ = roomBackZ + 0.32;

  const caseBack = new THREE.Mesh(
    track(new THREE.BoxGeometry(bookcaseW, bookcaseH, 0.06)),
    oakMat,
  );
  caseBack.position.set(bookcaseX, floorY + bookcaseH * 0.5, bookcaseZ - bookcaseD * 0.44);
  roomGroup.add(caseBack);

  for (const sx of [bookcaseX - bookcaseW * 0.47, bookcaseX + bookcaseW * 0.47]) {
    const sideBoard = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.08, bookcaseH, bookcaseD)),
      oakMat,
    );
    sideBoard.position.set(sx, floorY + bookcaseH * 0.5, bookcaseZ);
    roomGroup.add(sideBoard);
  }

  for (let shelfIdx = 0; shelfIdx < 5; shelfIdx++) {
    const sy = floorY + 0.08 + shelfIdx * 0.69;
    const shelfBoard = new THREE.Mesh(
      track(new THREE.BoxGeometry(bookcaseW, 0.06, bookcaseD)),
      oakMat,
    );
    shelfBoard.position.set(bookcaseX, sy, bookcaseZ);
    roomGroup.add(shelfBoard);
  }

  const bookColors = [0xc96b4b, 0x4c7399, 0xd8a852, 0x5c8570, 0x8d5b6e, 0xd4ccb8];
  for (let shelf = 0; shelf < 3; shelf++) {
    const shelfY = floorY + 0.8 + shelf * 0.69;
    for (let b = 0; b < 8; b++) {
      const bookH = 0.36 + ((b * 17 + shelf * 7) % 10) * 0.015;
      const bookMesh = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.13, bookH, 0.34)),
        track(
          new THREE.MeshStandardMaterial({
            color: bookColors[(b + shelf) % bookColors.length],
            roughness: 0.72,
          }),
        ),
      );
      bookMesh.position.set(bookcaseX - 0.65 + b * 0.18, shelfY + bookH * 0.5, bookcaseZ + 0.04);
      roomGroup.add(bookMesh);
    }
  }

  // Nightstand + glowing bedside lamp between bed & bookcase
  const nightstand = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.75, 0.65, 0.75)),
    oakMat,
  );
  nightstand.position.set(-2.2, floorY + 0.325, -94.5);
  roomGroup.add(nightstand);

  const lampShadeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffdfab,
      emissive: 0xffaa4d,
      emissiveIntensity: 1.45,
      roughness: 0.6,
    }),
  );
  const bedLampBase = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.09, 0.13, 0.22, 12)),
    charcoalMetalMat,
  );
  bedLampBase.position.set(-2.2, floorY + 0.76, -94.5);
  roomGroup.add(bedLampBase);
  const bedLampShade = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.15, 0.23, 0.28, 16)),
    lampShadeMat,
  );
  bedLampShade.position.set(-2.2, floorY + 1.0, -94.5);
  roomGroup.add(bedLampShade);

  // Framed wall posters over bed & left wall + subtle warm fairy string bulbs across back-left cornice
  const coupeTex = track(createWallArtTexture("coupe"));
  const geoTex = track(createWallArtTexture("geometric"));
  const addPoster = (
    tex: THREE.CanvasTexture,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    ry = 0,
  ) => {
    const frame = new THREE.Mesh(
      track(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.05)),
      charcoalMetalMat,
    );
    frame.position.set(x, y, z);
    frame.rotation.y = ry;
    roomGroup.add(frame);

    const art = new THREE.Mesh(
      track(new THREE.PlaneGeometry(w, h)),
      track(new THREE.MeshBasicMaterial({ map: tex })),
    );
    art.position.set(x + Math.sin(ry) * 0.032, y, z + Math.cos(ry) * 0.032);
    art.rotation.y = ry;
    roomGroup.add(art);
  };
  addPoster(coupeTex, 1.85, 1.3, -3.6, floorY + 2.55, roomBackZ + 0.08, 0);
  addPoster(geoTex, 1.15, 0.85, wallLeftX + 0.06, floorY + 2.45, -92.5, Math.PI * 0.5);

  // Subtle warm fairy string lights draped across upper back-left wall
  const warmFairyMat = track(new THREE.MeshBasicMaterial({ color: 0xffd58b }));
  for (let i = 0; i < 11; i++) {
    const fx = -5.0 + i * 0.45;
    const sag = Math.sin((i / 10) * Math.PI) * 0.35;
    const bulb = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.045, 8, 8)),
      warmFairyMat,
    );
    bulb.position.set(fx, ceilingY - 0.35 - sag, roomBackZ + 0.14);
    roomGroup.add(bulb);
  }

  // =========================================================================
  // STUDIO DESK & EMPTY ERGONOMIC CHAIR RIGHT IN FRONT OF SKYLINE/RIVER WINDOW
  // =========================================================================
  const deskX = 2.55;
  const deskZ = -94.25;
  const deskTopY = floorY + 1.02;

  const deskTop = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.3, 0.08, 1.45)),
    oakMat,
  );
  deskTop.position.set(deskX, deskTopY, deskZ);
  roomGroup.add(deskTop);

  for (const lx of [deskX - 1.45, deskX + 1.45]) {
    for (const lz of [deskZ - 0.58, deskZ + 0.58]) {
      const leg = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.07, 1.0, 0.07)),
        charcoalMetalMat,
      );
      leg.position.set(lx, floorY + 0.5, lz);
      roomGroup.add(leg);
    }
  }

  // Wide UI/UX & code monitor centered on oak desk against the starry skyline/river view
  const monitorStand = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.14, 0.42, 0.1)),
    charcoalMetalMat,
  );
  monitorStand.position.set(deskX + 0.15, deskTopY + 0.22, deskZ - 0.32);
  roomGroup.add(monitorStand);

  const monitorBody = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.52, 0.94, 0.08)),
    charcoalMetalMat,
  );
  monitorBody.position.set(deskX + 0.15, deskTopY + 0.68, deskZ - 0.24);
  roomGroup.add(monitorBody);

  const monitorUITex = track(createMonitorUITexture());
  const monitorScreen = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.44, 0.85)),
    track(new THREE.MeshBasicMaterial({ map: monitorUITex })),
  );
  monitorScreen.position.set(deskX + 0.15, deskTopY + 0.68, deskZ - 0.195);
  roomGroup.add(monitorScreen);

  // Keyboard, mug, DSLR Camera, and stacked books on desk surface
  const keyboard = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.72, 0.03, 0.32)),
    charcoalMetalMat,
  );
  keyboard.position.set(deskX + 0.15, deskTopY + 0.055, deskZ + 0.18);
  roomGroup.add(keyboard);

  // DSLR camera resting prominently on desk right
  const cameraBody = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.32, 0.2, 0.24)),
    charcoalMetalMat,
  );
  cameraBody.position.set(deskX - 0.88, deskTopY + 0.14, deskZ + 0.22);
  cameraBody.rotation.y = 0.42;
  roomGroup.add(cameraBody);
  const cameraLens = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.085, 0.095, 0.24, 16)),
    charcoalMetalMat,
  );
  cameraLens.rotation.x = Math.PI * 0.5;
  cameraLens.rotation.z = -0.42;
  cameraLens.position.set(deskX - 0.78, deskTopY + 0.14, deskZ + 0.36);
  roomGroup.add(cameraLens);

  const mug = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.075, 0.07, 0.14, 14)),
    track(new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.4 })),
  );
  mug.position.set(deskX + 1.05, deskTopY + 0.11, deskZ + 0.22);
  roomGroup.add(mug);

  for (let i = 0; i < 3; i++) {
    const deskBook = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.46, 0.06, 0.34)),
      track(
        new THREE.MeshStandardMaterial({
          color: bookColors[(i + 2) % bookColors.length],
          roughness: 0.7,
        }),
      ),
    );
    deskBook.position.set(deskX + 1.18, deskTopY + 0.07 + i * 0.062, deskZ - 0.15);
    deskBook.rotation.y = (i - 1) * 0.08;
    roomGroup.add(deskBook);
  }

  // Articulated warm glowing task lamp over left corner of desk
  const taskLampStem = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.03, 0.03, 0.75, 8)),
    charcoalMetalMat,
  );
  taskLampStem.position.set(deskX - 1.25, deskTopY + 0.38, deskZ - 0.28);
  taskLampStem.rotation.z = -0.24;
  roomGroup.add(taskLampStem);

  const taskLampHood = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.2, 0.26, 16)),
    charcoalMetalMat,
  );
  taskLampHood.position.set(deskX - 1.02, deskTopY + 0.78, deskZ - 0.22);
  taskLampHood.rotation.z = -0.62;
  roomGroup.add(taskLampHood);

  const taskBulb = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.08, 12, 12)),
    lampShadeMat,
  );
  taskBulb.position.set(deskX - 0.94, deskTopY + 0.68, deskZ - 0.22);
  roomGroup.add(taskBulb);

  // EMPTY Ergonomic Studio Chair gently angled in front of desk (NO person / fabricated likeness)
  const chairGroup = new THREE.Group();
  chairGroup.position.set(deskX + 0.1, floorY, deskZ + 1.15);
  chairGroup.rotation.y = 0.28;

  const chairBase = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.4, 0.44, 0.08, 10)),
    charcoalMetalMat,
  );
  chairBase.position.y = 0.06;
  chairGroup.add(chairBase);

  const chairPiston = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.055, 0.055, 0.56, 10)),
    charcoalMetalMat,
  );
  chairPiston.position.y = 0.36;
  chairGroup.add(chairPiston);

  const seatMat = track(
    new THREE.MeshStandardMaterial({ color: 0x202736, roughness: 0.7 }),
  );
  const chairSeat = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.82, 0.14, 0.82)),
    seatMat,
  );
  chairSeat.position.y = 0.68;
  chairGroup.add(chairSeat);

  const chairBack = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.74, 1.15, 0.12)),
    seatMat,
  );
  chairBack.position.set(0, 1.32, 0.36);
  chairBack.rotation.x = -0.1;
  chairGroup.add(chairBack);
  roomGroup.add(chairGroup);

  // Naturalistic pointed botanical leaf blades near window light
  const leafBladeTex = track(createLeafBladeTexture());
  const foliageMat = track(
    new THREE.MeshStandardMaterial({
      map: leafBladeTex,
      transparent: true,
      alphaTest: 0.45,
      roughness: 0.68,
      side: THREE.DoubleSide,
    }),
  );
  const potMat = track(
    new THREE.MeshStandardMaterial({ color: 0x8d6c52, roughness: 0.85 }),
  );
  const addPlant = (px: number, py: number, pz: number, scale: number) => {
    const pot = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.24 * scale, 0.18 * scale, 0.42 * scale, 14)),
      potMat,
    );
    pot.position.set(px, py + 0.21 * scale, pz);
    roomGroup.add(pot);

    for (let l = 0; l < 9; l++) {
      const ang = (l / 9) * Math.PI * 2 + l * 0.2;
      const stemH = (0.48 + (l % 3) * 0.14) * scale;
      const blade = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.28 * scale, 0.62 * scale)),
        foliageMat,
      );
      blade.position.set(
        px + Math.cos(ang) * 0.24 * scale,
        py + 0.32 * scale + stemH * 0.6,
        pz + Math.sin(ang) * 0.24 * scale,
      );
      blade.rotation.y = ang;
      blade.rotation.x = -0.58 - (l % 2) * 0.18;
      roomGroup.add(blade);
    }
  };
  addPlant(0.35, floorY, -95.25, 1.15);
  addPlant(4.65, floorY, -91.4, 1.0);

  // Practical warm lights inside studio room
  const deskWarmLight = new THREE.PointLight(0xffb45c, 22, 12, 1.45);
  deskWarmLight.position.set(deskX - 0.85, deskTopY + 0.88, deskZ - 0.15);
  roomGroup.add(deskWarmLight);

  const bedWarmLight = new THREE.PointLight(0xffad58, 17, 11, 1.5);
  bedWarmLight.position.set(-2.2, floorY + 1.25, -94.2);
  roomGroup.add(bedWarmLight);

  const roomFillLight = new THREE.PointLight(0x88b2e8, 8, 15, 1.6);
  roomFillLight.position.set(3.2, 17.5, -88.5);
  roomGroup.add(roomFillLight);

  group.add(roomGroup);

  return {
    group,
    windowBeacon,
    entryBloomSprite,
    update: (sec: number, progress: number) => {
      const exteriorVisibility = Math.max(
        0,
        1 - Math.max(0, (progress - 0.83) / 0.06),
      );
      (windowBeacon.material as THREE.SpriteMaterial).opacity =
        (0.68 + Math.sin(sec * 1.1) * 0.08) * exteriorVisibility;

      const bloomDist = Math.abs(progress - 0.875) / 0.042;
      const bloomEnvelope = Math.max(0, 1 - bloomDist * bloomDist);
      (entryBloomSprite.material as THREE.SpriteMaterial).opacity =
        bloomEnvelope * 0.52;
    },
  };
}
