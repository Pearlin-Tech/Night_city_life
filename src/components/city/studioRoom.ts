import * as THREE from "three";
import { buildCozyStudioInterior } from "../room/roomInteriorBuilder";
import type { FacadeTextures } from "./cityTextures";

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
 * Builds the 11-story residential brick building with a true 3D hollow 6th-floor window
 * opening at (0.6, 16.6, -84.0), backed seamlessly by the unified high-detail bedroom/workspace
 * interior (bed, calico cat, bookshelf, PS5 + TV station, Pearlin likeness, DSLR camera & skyline window).
 */
export function buildResidentialTargetAndStudio(
  facadeTextures: FacadeTextures,
  track: <T extends { dispose: () => void }>(item: T) => T,
): StudioRoomHandle {
  const group = new THREE.Group();

  const bCenterX = 0.6;
  const bWidth = 18;
  const bHeight = 32;
  const bDepth = 14.5;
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

  const ironBalconyMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x161d28,
      roughness: 0.42,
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

  // Unified rebuilt cozy studio bedroom/workspace behind 6th-floor aperture
  const interior = buildCozyStudioInterior(track, {
    maxAnisotropy: 4,
    includeFrontFacadeWall: false,
    enableDeskShadow: false,
  });
  interior.group.scale.setScalar(1.65);
  interior.group.position.set(bCenterX - 0.15, 14.0, -91.15);
  group.add(interior.group);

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

      interior.update(sec);
    },
  };
}
