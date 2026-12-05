import * as THREE from "three";

type TrackFn = <T extends { dispose: () => void }>(item: T) => T;

function createRoundedBoxShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w * 0.5;
  const hh = h * 0.5;
  const cr = Math.min(r, hw * 0.45, hh * 0.45);
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return s;
}

/**
 * Beveled architectural slab extruded cleanly with rounded corners — eliminates hard low-poly edges.
 */
function createBeveledPanelGeo(
  w: number,
  h: number,
  depth: number,
  radius = 0.02,
  bevel = 0.008,
): THREE.ExtrudeGeometry {
  const geo = new THREE.ExtrudeGeometry(createRoundedBoxShape(w, h, radius), {
    depth: Math.max(0.004, depth - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geo.center();
  return geo;
}

/**
 * Ergonomic high-back creator studio chair with 5-star caster base, armrests, sculpted backrest & lumbar.
 */
export function buildErgonomicChair(track: TrackFn): THREE.Group {
  const group = new THREE.Group();

  const leatherMat = track(
    new THREE.MeshStandardMaterial({ color: 0x171a22, roughness: 0.58, metalness: 0.08 }),
  );
  const bolsterMat = track(
    new THREE.MeshStandardMaterial({ color: 0x202530, roughness: 0.65, metalness: 0.05 }),
  );
  const metalMat = track(
    new THREE.MeshStandardMaterial({ color: 0x111419, roughness: 0.35, metalness: 0.78 }),
  );
  const accentStitchMat = track(
    new THREE.MeshStandardMaterial({ color: 0x8f2e28, roughness: 0.6 }),
  );

  // 5-star caster base + twin caster wheels resting at y = 0
  const casterGeo = track(new THREE.CylinderGeometry(0.024, 0.024, 0.024, 12));
  const armLegGeo = track(new THREE.BoxGeometry(0.036, 0.032, 0.32));
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const legGroup = new THREE.Group();
    legGroup.rotation.y = angle;

    const leg = new THREE.Mesh(armLegGeo, metalMat);
    leg.position.set(0, 0.075, 0.16);
    leg.rotation.x = 0.12;
    legGroup.add(leg);

    const wheel = new THREE.Mesh(casterGeo, leatherMat);
    wheel.rotation.z = Math.PI * 0.5;
    wheel.position.set(0, 0.024, 0.31);
    legGroup.add(wheel);

    group.add(legGroup);
  }

  // Pneumatic column
  const piston = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.032, 0.038, 0.34, 14)),
    metalMat,
  );
  piston.position.y = 0.25;
  group.add(piston);

  // Beveled ergonomic seat pan (top cushion surface ~ y = 0.48 matching Pearlin pelvis height)
  const seatPan = new THREE.Mesh(
    track(createBeveledPanelGeo(0.52, 0.5, 0.09, 0.07, 0.022)),
    leatherMat,
  );
  seatPan.rotation.x = Math.PI * 0.5;
  seatPan.position.set(0, 0.435, 0.04);
  seatPan.castShadow = true;
  seatPan.receiveShadow = true;
  group.add(seatPan);

  // Subtle side bolster wings & backrest spine
  const backGroup = new THREE.Group();
  backGroup.position.set(0, 0.45, -0.21);
  backGroup.rotation.x = -0.14;

  const backSpine = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.11, 0.52, 0.045)),
    metalMat,
  );
  backSpine.position.set(0, 0.24, -0.02);
  backGroup.add(backSpine);

  const backMain = new THREE.Mesh(
    track(createBeveledPanelGeo(0.46, 0.78, 0.09, 0.08, 0.024)),
    leatherMat,
  );
  backMain.position.set(0, 0.44, 0.025);
  backMain.castShadow = true;
  backGroup.add(backMain);

  // Lumbar bolster + top headrest cushion with subtle red side trim
  const headrest = new THREE.Mesh(
    track(createBeveledPanelGeo(0.28, 0.16, 0.075, 0.045, 0.018)),
    bolsterMat,
  );
  headrest.position.set(0, 0.86, 0.055);
  backGroup.add(headrest);

  const logoStitch = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.08, 0.012, 0.01)),
    accentStitchMat,
  );
  logoStitch.position.set(0, 0.89, -0.02);
  backGroup.add(logoStitch);

  group.add(backGroup);

  // Sculpted adjustable T-armrests
  for (const side of [-1, 1] as const) {
    const post = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.032, 0.22, 0.04)),
      metalMat,
    );
    post.position.set(side * 0.275, 0.53, 0.0);
    group.add(post);

    const pad = new THREE.Mesh(
      track(createBeveledPanelGeo(0.08, 0.26, 0.035, 0.025, 0.008)),
      bolsterMat,
    );
    pad.rotation.x = Math.PI * 0.5;
    pad.position.set(side * 0.275, 0.645, 0.05);
    group.add(pad);
  }

  return group;
}

/**
 * Author detailed Queen platform bed with layered sculpted wrinkled duvet, pillows, walnut headboard,
 * and an animated gently-breathing Calico Cat curled on the blanket.
 */
export function buildLayeredBedAndCat(
  track: TrackFn,
  walnutMat: THREE.Material,
  duvetTex: THREE.Texture,
  sheetTex: THREE.Texture,
  calicoTex: THREE.Texture,
): {
  group: THREE.Group;
  catTargets: THREE.Object3D[];
  setCatHighlight: (active: boolean) => void;
  triggerPet: () => void;
  updateCat: (sec: number, visitorYawOffset?: number) => void;
} {
  const group = new THREE.Group();

  const brassMat = track(
    new THREE.MeshStandardMaterial({ color: 0xb69558, roughness: 0.4, metalness: 0.72 }),
  );
  const duvetMat = track(
    new THREE.MeshStandardMaterial({
      map: duvetTex,
      roughness: 0.9,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );
  const sheetMat = track(
    new THREE.MeshStandardMaterial({
      map: sheetTex,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );

  // Platform base + corner legs
  const platform = new THREE.Mesh(
    track(createBeveledPanelGeo(1.76, 2.18, 0.16, 0.04, 0.015)),
    walnutMat,
  );
  platform.rotation.x = Math.PI * 0.5;
  platform.position.set(0, 0.22, 0);
  platform.castShadow = true;
  platform.receiveShadow = true;
  group.add(platform);

  const legGeo = track(new THREE.CylinderGeometry(0.03, 0.02, 0.16, 10));
  for (const lx of [-0.78, 0.78]) {
    for (const lz of [-0.98, 0.98]) {
      const leg = new THREE.Mesh(legGeo, walnutMat);
      leg.position.set(lx, 0.08, lz);
      group.add(leg);
    }
  }

  // Tall walnut headboard with recessed vertical panel bevel
  const headboard = new THREE.Mesh(
    track(createBeveledPanelGeo(1.82, 0.96, 0.08, 0.04, 0.018)),
    walnutMat,
  );
  headboard.position.set(0, 0.64, -1.07);
  headboard.castShadow = true;
  headboard.receiveShadow = true;
  group.add(headboard);

  // Lower mattress (crisp off-white fitted edge)
  const mattress = new THREE.Mesh(
    track(createBeveledPanelGeo(1.66, 2.06, 0.22, 0.05, 0.03)),
    sheetMat,
  );
  mattress.rotation.x = Math.PI * 0.5;
  mattress.position.set(0, 0.39, 0.0);
  mattress.receiveShadow = true;
  group.add(mattress);

  // Sculpted vertex-draped duvet mesh covering bottom ~76% of bed cleanly above mattress top (y = 0.50)
  const duvetGeo = track(new THREE.PlaneGeometry(1.94, 1.82, 28, 28));
  const posAttr = duvetGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const u = posAttr.getX(i); // -0.97 .. +0.97
    const v = posAttr.getY(i); // -0.91 .. +0.91

    let x = u;
    let z = -v; // plane rotates -PI/2 around X later, so Y_local -> Z_world height, -Y_local -> +Z
    let heightY = 0.538;

    // Soft longitudinal fabric folds strictly positive/gentle above mattress top
    const ripple =
      Math.sin(u * 7.5 + v * 4.2) * 0.011 +
      Math.cos(u * 13.0 - v * 5.0) * 0.006;
    heightY += ripple;

    // Natural gravity drape downward outside left & right mattress edges (|u| > 0.84)
    const sideExcess = Math.max(0, Math.abs(u) - 0.84);
    if (sideExcess > 0) {
      const drapeFrac = Math.min(1, sideExcess / 0.13);
      x = Math.sign(u) * (0.84 + Math.sin(drapeFrac * Math.PI * 0.45) * 0.075);
      heightY -= drapeFrac * drapeFrac * 0.28 + Math.sin(v * 9.0) * 0.01 * drapeFrac;
    }

    // Natural drape over foot of bed (v < -0.74 => z > 0.74)
    const footExcess = Math.max(0, -v - 0.74);
    if (footExcess > 0) {
      const fFrac = Math.min(1, footExcess / 0.17);
      z = 0.74 + Math.sin(fFrac * Math.PI * 0.44) * 0.08;
      heightY -= fFrac * fFrac * 0.26 + Math.cos(u * 8.5) * 0.012 * fFrac;
    }

    posAttr.setXYZ(i, x, z, heightY);
  }
  duvetGeo.computeVertexNormals();
  const duvetMesh = new THREE.Mesh(duvetGeo, duvetMat);
  duvetMesh.rotation.x = -Math.PI * 0.5;
  duvetMesh.position.set(0, 0, 0.22);
  duvetMesh.castShadow = true;
  duvetMesh.receiveShadow = true;
  group.add(duvetMesh);

  // Soft folded top bedsheet border & two plumped pillows with central dent
  const pillowGeo = track(new THREE.SphereGeometry(0.32, 18, 14));
  pillowGeo.scale(1.18, 0.34, 0.68);
  for (const px of [-0.42, 0.42]) {
    const p = new THREE.Mesh(pillowGeo, sheetMat);
    p.position.set(px, 0.565, -0.74);
    p.rotation.x = 0.16;
    p.rotation.z = px * -0.06;
    p.castShadow = true;
    p.receiveShadow = true;
    group.add(p);
  }

  // Brass bed-side hardware dot on headboard
  const accent = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.74, 0.018, 0.01)),
    brassMat,
  );
  accent.position.set(0, 0.96, -1.03);
  group.add(accent);

  // --- Sculpted Tri-Color Calico Cat curled on the duvet (video_room_04.png / 06.png) ---
  const catRoot = new THREE.Group();
  catRoot.position.set(0.28, 0.548, 0.18);
  catRoot.scale.setScalar(1.2);
  catRoot.rotation.y = 0.42;

  const calicoMat = track(
    new THREE.MeshStandardMaterial({
      map: calicoTex,
      roughness: 0.86,
      metalness: 0.02,
    }),
  );
  const creamFurMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf1e8da, roughness: 0.88 }),
  );
  const innerEarMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd1948d, roughness: 0.8 }),
  );
  const catEyeMat = track(
    new THREE.MeshStandardMaterial({ color: 0x89a85a, roughness: 0.25 }),
  );
  const catDarkMat = track(
    new THREE.MeshStandardMaterial({ color: 0x201917, roughness: 0.85 }),
  );

  const catBodyGeo = track(new THREE.SphereGeometry(0.145, 18, 14));
  catBodyGeo.scale(0.9, 0.72, 1.38);
  const catBody = new THREE.Mesh(catBodyGeo, calicoMat);
  catBody.position.set(0, 0.09, 0);
  catBody.castShadow = true;
  catRoot.add(catBody);

  // Creamy fluffy chest & front folded paws
  const chest = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.088, 14, 12)),
    creamFurMat,
  );
  chest.position.set(0, 0.105, 0.14);
  catRoot.add(chest);

  const pawGeo = track(new THREE.SphereGeometry(0.032, 10, 8));
  pawGeo.scale(0.9, 0.65, 1.45);
  for (const side of [-1, 1] as const) {
    const paw = new THREE.Mesh(pawGeo, creamFurMat);
    paw.position.set(side * 0.042, 0.024, 0.2);
    catRoot.add(paw);
  }

  // Sculpted Cat Head turned attentively toward Pearlin/window
  const catHeadGroup = new THREE.Group();
  catHeadGroup.position.set(0.02, 0.19, 0.18);
  catHeadGroup.rotation.y = 0.25;

  const catHead = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.072, 16, 14)),
    calicoMat,
  );
  catHead.scale.set(1.06, 0.94, 0.96);
  catHeadGroup.add(catHead);

  const muzzle = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.032, 12, 10)),
    creamFurMat,
  );
  muzzle.scale.set(1.15, 0.8, 0.9);
  muzzle.position.set(0, -0.016, 0.062);
  catHeadGroup.add(muzzle);

  // Perked pointed ears
  const earConeGeo = track(new THREE.ConeGeometry(0.028, 0.056, 6));
  const innerEarGeo = track(new THREE.ConeGeometry(0.016, 0.038, 6));
  const catEyes: THREE.Mesh[] = [];
  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(earConeGeo, side === -1 ? catDarkMat : calicoMat);
    ear.position.set(side * 0.045, 0.068, 0.005);
    ear.rotation.z = side * -0.28;
    ear.rotation.x = 0.14;
    catHeadGroup.add(ear);

    const earIn = new THREE.Mesh(innerEarGeo, innerEarMat);
    earIn.position.set(side * 0.045, 0.064, 0.016);
    earIn.rotation.z = side * -0.28;
    earIn.rotation.x = 0.14;
    catHeadGroup.add(earIn);

    const eye = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.009, 8, 8)),
      catEyeMat,
    );
    eye.position.set(side * 0.026, 0.006, 0.062);
    catEyes.push(eye);
    catHeadGroup.add(eye);
  }
  catRoot.add(catHeadGroup);

  // Curled tricolor tail sweeping cleanly beside haunch
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-0.04, 0.06, -0.16);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.11, -0.02, -0.05),
    new THREE.Vector3(-0.15, -0.03, 0.07),
    new THREE.Vector3(-0.09, -0.025, 0.18),
  ]);
  const tailMesh = new THREE.Mesh(
    track(new THREE.TubeGeometry(tailCurve, 16, 0.022, 8, false)),
    catDarkMat,
  );
  tailPivot.add(tailMesh);
  catRoot.add(tailPivot);

  group.add(catRoot);

  let petUntil = -1;
  let lastSec = 0;

  return {
    group,
    catTargets: [catBody, catHead],
    setCatHighlight: (active: boolean) => {
      calicoMat.emissive.setHex(active ? 0x422a14 : 0x000000);
      calicoMat.emissiveIntensity = active ? 0.35 : 0;
    },
    triggerPet: () => {
      petUntil = lastSec + 2.8;
    },
    updateCat: (sec: number, visitorYawOffset = 0) => {
      lastSec = sec;
      const petRemaining = Math.max(0, petUntil - sec);
      const petEnv =
        petRemaining > 0 ? Math.sin(Math.min(1, petRemaining / 2.8) * Math.PI) : 0;

      catBody.scale.set(
        0.9,
        0.72 + Math.sin(sec * 1.4) * 0.022 + petEnv * 0.065,
        1.38 + petEnv * 0.08,
      );
      tailPivot.rotation.y =
        Math.sin(sec * (petEnv > 0.05 ? 3.2 : 0.9)) * (0.08 + petEnv * 0.14);

      const targetHeadYaw =
        petEnv > 0.05
          ? Math.max(-0.45, Math.min(0.65, visitorYawOffset))
          : 0.25 + Math.sin(sec * 0.35) * 0.06;
      catHeadGroup.rotation.y += (targetHeadYaw - catHeadGroup.rotation.y) * 0.1;
      catHeadGroup.rotation.x = petEnv * -0.14;

      const idleBlinkPhase = sec % 4.6;
      const idleBlink = idleBlinkPhase > 4.44 ? 0.15 : 1.0;
      const eyeScaleY = petEnv > 0.15 ? 0.25 : idleBlink;
      for (const eye of catEyes) {
        eye.scale.y = eyeScaleY;
      }
    },
  };
}

/**
 * Tall 6-shelf Walnut Bookcase stocked with varied leaning/upright volumes, woven bins,
 * framed print & cascading trailing ivy plant.
 */
export function buildDetailedBookshelf(
  track: TrackFn,
  walnutMat: THREE.Material,
  foliageMat: THREE.Material,
  smallSketchTex: THREE.Texture,
): {
  group: THREE.Group;
  bookshelfTargets: THREE.Object3D[];
  setBookshelfHighlight: (active: boolean) => void;
} {
  const group = new THREE.Group();
  const w = 1.42;
  const h = 2.28;
  const d = 0.38;

  // Backboard, crown trim, and vertical stiles
  const backMat = track(
    new THREE.MeshStandardMaterial({ color: 0x261810, roughness: 0.92 }),
  );
  const back = new THREE.Mesh(
    track(new THREE.BoxGeometry(w - 0.04, h - 0.06, 0.025)),
    backMat,
  );
  back.position.set(0, h * 0.5, -d * 0.5 + 0.015);
  group.add(back);

  const sideGeo = track(createBeveledPanelGeo(0.035, h, d, 0.008, 0.005));
  for (const sx of [-w * 0.5 + 0.02, w * 0.5 - 0.02]) {
    const side = new THREE.Mesh(sideGeo, walnutMat);
    side.position.set(sx, h * 0.5, 0);
    side.castShadow = true;
    side.receiveShadow = true;
    group.add(side);
  }

  const shelfGeo = track(createBeveledPanelGeo(w - 0.03, 0.032, d, 0.006, 0.005));
  const shelfY = [0.06, 0.42, 0.8, 1.18, 1.56, 1.92, 2.26];
  for (const y of shelfY) {
    const shelf = new THREE.Mesh(shelfGeo, walnutMat);
    shelf.rotation.x = Math.PI * 0.5;
    shelf.position.set(0, y, 0);
    shelf.receiveShadow = true;
    shelf.castShadow = true;
    group.add(shelf);
  }

  // Woven storage baskets on bottom shelf (y = 0.08)
  const basketMat = track(
    new THREE.MeshStandardMaterial({ color: 0xbcb6aa, roughness: 0.9 }),
  );
  const basketGeo = track(createBeveledPanelGeo(0.56, 0.27, 0.3, 0.02, 0.01));
  for (const bx of [-0.33, 0.33]) {
    const b = new THREE.Mesh(basketGeo, basketMat);
    b.position.set(bx, 0.22, 0.01);
    b.castShadow = true;
    group.add(b);
  }

  // Muted rich book palette across shelves 2..5
  const bookPalette = [
    0x273549, 0x73302b, 0x3b4d3b, 0xb89668, 0x423a4c, 0x1d232d, 0x8d6346, 0xc9c2b4,
  ];
  const bookMats = bookPalette.map((hex) =>
    track(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.78 })),
  );
  const unitBookGeo = track(new THREE.BoxGeometry(1, 1, 1));

  for (let row = 1; row < 5; row++) {
    const baseY = shelfY[row] + 0.016;
    let cx = -w * 0.5 + 0.09;
    let idx = row * 11;
    while (cx < w * 0.5 - 0.14) {
      if (row === 3 && Math.abs(cx - 0.18) < 0.14) {
        // Leave intentional breathing pocket for ceramic sculpture/bookend
        const vase = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.045, 0.06, 0.16, 12)),
          bookMats[7],
        );
        vase.position.set(cx + 0.05, baseY + 0.08, 0.02);
        group.add(vase);
        cx += 0.22;
        continue;
      }
      const bw = 0.028 + (idx % 4) * 0.008;
      const bh = 0.21 + (idx % 5) * 0.022;
      const bd = 0.22 + (idx % 3) * 0.02;
      const lean = idx % 9 === 0 ? 0.14 : 0;

      const book = new THREE.Mesh(unitBookGeo, bookMats[idx % bookMats.length]);
      book.scale.set(bw, bh, bd);
      book.position.set(cx + bw * 0.5, baseY + bh * 0.5, 0.02);
      book.rotation.z = lean;
      book.castShadow = true;
      group.add(book);

      cx += bw + (lean ? 0.032 : 0.005);
      idx++;
    }
  }

  // Top of bookcase: small framed print + cascading potted plant
  const topY = shelfY[6] + 0.016;
  const topFrame = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.28, 0.34, 0.025)),
    walnutMat,
  );
  topFrame.position.set(-0.28, topY + 0.17, -0.04);
  topFrame.rotation.x = -0.14;
  group.add(topFrame);

  const topPrint = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.23, 0.29)),
    track(new THREE.MeshStandardMaterial({ map: smallSketchTex, roughness: 0.85 })),
  );
  topPrint.position.set(-0.28, topY + 0.17, -0.025);
  topPrint.rotation.x = -0.14;
  group.add(topPrint);

  const pot = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.095, 0.075, 0.15, 14)),
    track(new THREE.MeshStandardMaterial({ color: 0x3b414a, roughness: 0.82 })),
  );
  pot.position.set(0.42, topY + 0.075, 0.04);
  group.add(pot);

  const leafGeo = track(new THREE.PlaneGeometry(0.09, 0.17));
  for (let i = 0; i < 10; i++) {
    const leaf = new THREE.Mesh(leafGeo, foliageMat);
    const drop = i > 5 ? (i - 5) * 0.09 : 0;
    leaf.position.set(
      0.42 + (i % 3) * 0.06,
      topY + 0.17 - drop,
      0.08 + (i % 2) * 0.07,
    );
    leaf.rotation.set(-0.6 - drop * 1.2, i * 0.65, 0.2);
    group.add(leaf);
  }

  const shelfHit = new THREE.Mesh(
    track(new THREE.BoxGeometry(w, h, d)),
    track(
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    ),
  );
  shelfHit.position.set(0, h * 0.5, 0);
  group.add(shelfHit);

  return {
    group,
    bookshelfTargets: [shelfHit, back],
    setBookshelfHighlight: (active: boolean) => {
      backMat.emissive.setHex(active ? 0x452d14 : 0x000000);
      backMat.emissiveIntensity = active ? 0.55 : 0;
    },
  };
}

/**
 * PlayStation 5 Console + DualSense Controller + 50" 4K OLED TV resting on a slatted walnut media console
 * along the left room wall (matching both video media cabinet + Pearlin's request!).
 */
export function buildPlayStationMediaStation(
  track: TrackFn,
  walnutMat: THREE.Material,
  tvScreenTex: THREE.Texture,
): {
  group: THREE.Group;
  tvTargets: THREE.Object3D[];
  setTvPower: (on: boolean) => void;
  setTvHighlight: (active: boolean) => void;
} {
  const group = new THREE.Group();

  const whiteShellMat = track(
    new THREE.MeshStandardMaterial({ color: 0xe6e8ee, roughness: 0.34, metalness: 0.06 }),
  );
  const glossBlackMat = track(
    new THREE.MeshStandardMaterial({ color: 0x0d1016, roughness: 0.22, metalness: 0.35 }),
  );
  const psGlowMat = track(new THREE.MeshBasicMaterial({ color: 0x5ea6ff }));
  const brassMat = track(
    new THREE.MeshStandardMaterial({ color: 0xab8a52, roughness: 0.42, metalness: 0.72 }),
  );

  // Mid-century slatted walnut media credenza (width = 1.68, depth = 0.44, top = y 0.56)
  const credenzaBody = new THREE.Mesh(
    track(createBeveledPanelGeo(1.68, 0.38, 0.44, 0.02, 0.01)),
    walnutMat,
  );
  credenzaBody.position.set(0, 0.37, 0);
  credenzaBody.castShadow = true;
  credenzaBody.receiveShadow = true;
  group.add(credenzaBody);

  // Recessed slatted cabinet fronts + brass pulls
  for (const sx of [-0.42, 0.42]) {
    const door = new THREE.Mesh(
      track(createBeveledPanelGeo(0.76, 0.32, 0.025, 0.01, 0.005)),
      track(new THREE.MeshStandardMaterial({ color: 0x2c1c12, roughness: 0.75 })),
    );
    door.position.set(sx, 0.37, 0.22);
    group.add(door);

    const knob = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.014, 0.014, 0.025, 10)),
      brassMat,
    );
    knob.rotation.x = Math.PI * 0.5;
    knob.position.set(sx + (sx < 0 ? 0.28 : -0.28), 0.37, 0.24);
    group.add(knob);
  }

  // Splayed legs
  const legGeo = track(new THREE.CylinderGeometry(0.022, 0.014, 0.21, 10));
  for (const lx of [-0.74, 0.74]) {
    for (const lz of [-0.15, 0.15]) {
      const leg = new THREE.Mesh(legGeo, walnutMat);
      leg.position.set(lx, 0.1, lz);
      leg.rotation.z = lx < 0 ? 0.1 : -0.1;
      group.add(leg);
    }
  }

  const topY = 0.565;

  // Sleek 50" 4K OLED TV standing slightly left on console (width 1.18m, height 0.68m)
  const tvGroup = new THREE.Group();
  tvGroup.position.set(-0.22, topY, -0.06);

  const standFoot = new THREE.Mesh(
    track(createBeveledPanelGeo(0.46, 0.018, 0.18, 0.01, 0.004)),
    glossBlackMat,
  );
  standFoot.position.set(0, 0.01, 0.02);
  tvGroup.add(standFoot);

  const tvNeck = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.09, 0.12, 0.03)),
    glossBlackMat,
  );
  tvNeck.position.set(0, 0.07, -0.02);
  tvGroup.add(tvNeck);

  const tvPanelMat = track(
    new THREE.MeshStandardMaterial({
      map: tvScreenTex,
      emissiveMap: tvScreenTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.72,
      roughness: 0.14,
      metalness: 0.12,
    }),
  );
  const tvChassisMat = track(
    new THREE.MeshStandardMaterial({ color: 0x0d1016, roughness: 0.22, metalness: 0.35 }),
  );
  const tvChassis = new THREE.Mesh(
    track(createBeveledPanelGeo(1.18, 0.67, 0.032, 0.012, 0.005)),
    tvChassisMat,
  );
  tvChassis.position.set(0, 0.42, 0);
  tvChassis.castShadow = true;
  tvGroup.add(tvChassis);

  const tvPanel = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.13, 0.63)),
    tvPanelMat,
  );
  tvPanel.position.set(0, 0.42, 0.019);
  tvGroup.add(tvPanel);
  group.add(tvGroup);

  // Sculpted Upright PlayStation 5 Console beside TV (+0.58 X)
  const ps5Group = new THREE.Group();
  ps5Group.position.set(0.58, topY, 0.02);
  ps5Group.rotation.y = -0.22;

  const psBase = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.11, 0.115, 0.018, 18)),
    glossBlackMat,
  );
  psBase.position.y = 0.009;
  ps5Group.add(psBase);

  // Curved gloss black core spire
  const psCore = new THREE.Mesh(
    track(createBeveledPanelGeo(0.076, 0.37, 0.24, 0.02, 0.01)),
    glossBlackMat,
  );
  psCore.position.y = 0.2;
  ps5Group.add(psCore);

  // Sculpted twin white V-wing faceplates subtly flaring at top
  const wingGeo = track(createBeveledPanelGeo(0.016, 0.39, 0.265, 0.015, 0.005));
  for (const side of [-1, 1] as const) {
    const wing = new THREE.Mesh(wingGeo, whiteShellMat);
    wing.position.set(side * 0.044, 0.21, 0.0);
    wing.rotation.z = side * -0.045;
    wing.castShadow = true;
    ps5Group.add(wing);

    // Dual subtle signature PlayStation blue LED hairline strips inside intake
    const ledStrip = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.004, 0.32, 0.008)),
      psGlowMat,
    );
    ledStrip.position.set(side * 0.036, 0.215, 0.118);
    ps5Group.add(ledStrip);
  }
  group.add(ps5Group);

  // Sculpted DualSense Controller resting cleanly in front of console
  const padGroup = new THREE.Group();
  padGroup.position.set(0.4, topY + 0.018, 0.13);
  padGroup.rotation.y = 0.3;

  const padCenter = new THREE.Mesh(
    track(createBeveledPanelGeo(0.095, 0.032, 0.072, 0.015, 0.006)),
    whiteShellMat,
  );
  padGroup.add(padCenter);

  const gripGeo = track(new THREE.CylinderGeometry(0.016, 0.019, 0.095, 10));
  for (const side of [-1, 1] as const) {
    const grip = new THREE.Mesh(gripGeo, whiteShellMat);
    grip.position.set(side * 0.056, -0.008, 0.034);
    grip.rotation.x = 1.15;
    grip.rotation.z = side * -0.35;
    padGroup.add(grip);

    const stick = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.009, 0.009, 0.014, 10)),
      glossBlackMat,
    );
    stick.position.set(side * 0.022, 0.02, 0.01);
    padGroup.add(stick);
  }
  group.add(padGroup);

  let currentTvOn = true;
  const applyTvState = (on: boolean, highlighted: boolean) => {
    currentTvOn = on;
    if (on) {
      tvPanelMat.map = tvScreenTex;
      tvPanelMat.emissiveMap = tvScreenTex;
      tvPanelMat.color.setHex(0xffffff);
      tvPanelMat.emissive.setHex(0xffffff);
      tvPanelMat.emissiveIntensity = highlighted ? 0.92 : 0.68;
      tvPanelMat.roughness = 0.14;
      psGlowMat.color.setHex(0x5ea6ff);
    } else {
      tvPanelMat.map = null;
      tvPanelMat.emissiveMap = null;
      tvPanelMat.color.setHex(0x0a0e16);
      tvPanelMat.emissive.setHex(highlighted ? 0x262f42 : 0x000000);
      tvPanelMat.emissiveIntensity = highlighted ? 0.35 : 0;
      tvPanelMat.roughness = 0.08;
      psGlowMat.color.setHex(0x182130);
    }
    tvPanelMat.needsUpdate = true;
    tvChassisMat.emissive.setHex(highlighted ? 0x2a2010 : 0x000000);
    tvChassisMat.emissiveIntensity = highlighted ? 0.45 : 0;
  };

  return {
    group,
    tvTargets: [tvPanel, tvChassis],
    setTvPower: (on: boolean) => applyTvState(on, false),
    setTvHighlight: (active: boolean) => applyTvState(currentTvOn, active),
  };
}

/**
 * Authored Workstation Desk, Frameless Monitor + UI screen, Studio Speaker, Mechanical Keyboard,
 * Mirrorless DSLR Camera, Articulated Task Lamp, PC Tower + draped cables.
 */
export function buildWorkstationAndCamera(
  track: TrackFn,
  oakMat: THREE.Material,
  monitorUITex: THREE.Texture,
): {
  group: THREE.Group;
  deskLampLight: THREE.SpotLight;
  computerTargets: THREE.Object3D[];
  cameraTargets: THREE.Object3D[];
  monitorScreenMat: THREE.MeshStandardMaterial;
  setCameraHighlight: (active: boolean) => void;
} {
  const group = new THREE.Group();

  const metalBlackMat = track(
    new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.36, metalness: 0.72 }),
  );
  const aluminumMat = track(
    new THREE.MeshStandardMaterial({ color: 0x9aa2ad, roughness: 0.32, metalness: 0.85 }),
  );
  const matClothMat = track(
    new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.92 }),
  );
  const ceramicMat = track(
    new THREE.MeshStandardMaterial({ color: 0xded9cf, roughness: 0.38 }),
  );
  const speakerWoodMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3a2b22, roughness: 0.72 }),
  );
  const bulbEmissiveMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff0cc,
      emissive: new THREE.Color(0xffbe66),
      emissiveIntensity: 2.2,
    }),
  );

  // Desk center sits at local (0, 0, 0); desk surface height y = 0.75m; width (along Z) = 1.85m, depth (along X) = 0.88m
  const deskY = 0.75;
  const deskDepthX = 0.88;
  const deskWidthZ = 1.92;

  // Beveled solid oak desktop facing -X (person sits on -X facing +X window wall)
  const tabletop = new THREE.Mesh(
    track(createBeveledPanelGeo(deskDepthX, deskWidthZ, 0.042, 0.03, 0.01)),
    oakMat,
  );
  tabletop.rotation.x = Math.PI * 0.5;
  tabletop.position.set(0, deskY - 0.02, 0);
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;
  group.add(tabletop);

  // Steel standing-desk T-legs & under-bar beam
  const legPillarGeo = track(new THREE.BoxGeometry(0.075, deskY - 0.04, 0.075));
  const footSkidGeo = track(createBeveledPanelGeo(0.72, 0.068, 0.03, 0.015, 0.006));
  for (const lz of [-deskWidthZ * 0.42, deskWidthZ * 0.42]) {
    const pillar = new THREE.Mesh(legPillarGeo, metalBlackMat);
    pillar.position.set(0, (deskY - 0.04) * 0.5, lz);
    pillar.castShadow = true;
    group.add(pillar);

    const skid = new THREE.Mesh(footSkidGeo, metalBlackMat);
    skid.rotation.x = Math.PI * 0.5;
    skid.position.set(0, 0.016, lz);
    group.add(skid);
  }
  const crossbar = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.06, 0.05, deskWidthZ * 0.84)),
    metalBlackMat,
  );
  crossbar.position.set(0.14, deskY - 0.08, 0);
  group.add(crossbar);

  // Matte-black Mid-Tower PC on oak floor at right side of desk (+0.62 Z) with subtle warm power LED + routed cable
  const pcTower = new THREE.Mesh(
    track(createBeveledPanelGeo(0.42, 0.46, 0.21, 0.02, 0.008)),
    metalBlackMat,
  );
  pcTower.position.set(0.04, 0.23, 0.64);
  pcTower.castShadow = true;
  group.add(pcTower);

  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24, deskY - 0.04, 0.14),
    new THREE.Vector3(0.28, 0.48, 0.42),
    new THREE.Vector3(0.18, 0.26, 0.54),
  ]);
  group.add(
    new THREE.Mesh(
      track(new THREE.TubeGeometry(cableCurve, 12, 0.008, 6, false)),
      metalBlackMat,
    ),
  );

  // Extended Charcoal Felt Desk Mat (-0.18 Z to +0.28 Z)
  const deskMat = new THREE.Mesh(
    track(createBeveledPanelGeo(0.42, 0.84, 0.007, 0.02, 0.002)),
    matClothMat,
  );
  deskMat.rotation.x = Math.PI * 0.5;
  deskMat.position.set(-0.14, deskY + 0.004, 0.02);
  deskMat.receiveShadow = true;
  group.add(deskMat);

  // 27" Studio Monitor facing -X (toward Pearlin) with thin aluminum bezel & crisp Figma/code screen
  const monGroup = new THREE.Group();
  monGroup.position.set(0.2, deskY, 0.02);
  monGroup.rotation.y = -Math.PI * 0.5;

  const monBase = new THREE.Mesh(
    track(createBeveledPanelGeo(0.22, 0.18, 0.014, 0.015, 0.004)),
    aluminumMat,
  );
  monBase.rotation.x = Math.PI * 0.5;
  monBase.position.set(0, 0.008, -0.02);
  monGroup.add(monBase);

  const monNeck = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.055, 0.24, 0.028)),
    aluminumMat,
  );
  monNeck.position.set(0, 0.13, -0.045);
  monNeck.rotation.x = -0.08;
  monGroup.add(monNeck);

  const monChassis = new THREE.Mesh(
    track(createBeveledPanelGeo(0.68, 0.4, 0.028, 0.012, 0.004)),
    metalBlackMat,
  );
  monChassis.position.set(0, 0.31, 0);
  monChassis.castShadow = true;
  monGroup.add(monChassis);

  const monScreenMat = track(
    new THREE.MeshStandardMaterial({
      map: monitorUITex,
      emissiveMap: monitorUITex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.78,
      roughness: 0.2,
    }),
  );
  const monScreen = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.64, 0.36)),
    monScreenMat,
  );
  monScreen.position.set(0, 0.31, 0.016);
  monGroup.add(monScreen);
  group.add(monGroup);

  // Studio Bookshelf Speaker left of monitor (-0.42 Z)
  const speaker = new THREE.Mesh(
    track(createBeveledPanelGeo(0.18, 0.25, 0.15, 0.015, 0.006)),
    speakerWoodMat,
  );
  speaker.position.set(0.22, deskY + 0.125, -0.44);
  speaker.rotation.y = -Math.PI * 0.42;
  speaker.castShadow = true;
  group.add(speaker);

  const woofer = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.048, 0.036, 0.015, 16)),
    aluminumMat,
  );
  woofer.rotation.z = Math.PI * 0.5;
  woofer.position.set(0.145, deskY + 0.095, -0.42);
  woofer.rotation.y = 0.25;
  group.add(woofer);

  // Mechanical 65% Keyboard (angled chassis + distinct keycap stepped tiers) & Wireless Mouse
  const kbChassis = new THREE.Mesh(
    track(createBeveledPanelGeo(0.145, 0.34, 0.022, 0.01, 0.004)),
    metalBlackMat,
  );
  kbChassis.rotation.x = Math.PI * 0.5;
  kbChassis.rotation.y = -0.06;
  kbChassis.position.set(-0.14, deskY + 0.018, -0.04);
  group.add(kbChassis);

  const keyRowMat = track(
    new THREE.MeshStandardMaterial({ color: 0x2f3542, roughness: 0.65 }),
  );
  for (let kr = 0; kr < 4; kr++) {
    const keyRow = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.02, 0.012, 0.305)),
      keyRowMat,
    );
    keyRow.position.set(-0.18 + kr * 0.027, deskY + 0.032, -0.04);
    group.add(keyRow);
  }

  const mouse = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.032, 12, 10)),
    metalBlackMat,
  );
  mouse.scale.set(1.6, 0.65, 0.95);
  mouse.position.set(-0.15, deskY + 0.018, 0.26);
  group.add(mouse);

  // Ceramic Coffee Mug & Spiral Notebook on right foreground corner
  const mug = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.042, 0.038, 0.092, 16)),
    ceramicMat,
  );
  mug.position.set(-0.08, deskY + 0.046, 0.45);
  mug.castShadow = true;
  group.add(mug);

  const notebook = new THREE.Mesh(
    track(createBeveledPanelGeo(0.18, 0.24, 0.016, 0.008, 0.003)),
    ceramicMat,
  );
  notebook.rotation.x = Math.PI * 0.5;
  notebook.rotation.z = 0.24;
  notebook.position.set(-0.22, deskY + 0.012, 0.52);
  group.add(notebook);

  // --- PEARLIN'S HERO CAMERA (foreground right desk corner +0.68 Z & front-left spare lens body feel) ---
  const cameraMetalMat = track(
    new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.36, metalness: 0.72 }),
  );
  const buildCameraUnit = (cx: number, cz: number, ry: number) => {
    const camGroup = new THREE.Group();
    camGroup.position.set(cx, deskY, cz);
    camGroup.rotation.y = ry;

    const camBody = new THREE.Mesh(
      track(createBeveledPanelGeo(0.142, 0.094, 0.062, 0.014, 0.006)),
      cameraMetalMat,
    );
    camBody.position.y = 0.048;
    camBody.castShadow = true;
    camGroup.add(camBody);

    const evf = new THREE.Mesh(
      track(createBeveledPanelGeo(0.056, 0.032, 0.054, 0.008, 0.004)),
      cameraMetalMat,
    );
    evf.position.set(0, 0.105, -0.005);
    camGroup.add(evf);

    for (const dx of [-0.045, 0.044]) {
      const dial = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.015, 0.015, 0.014, 14)),
        aluminumMat,
      );
      dial.position.set(dx, 0.101, 0);
      camGroup.add(dial);
    }

    const mountRing = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.038, 0.04, 0.016, 18)),
      aluminumMat,
    );
    mountRing.rotation.x = Math.PI * 0.5;
    mountRing.position.set(0.008, 0.046, 0.036);
    camGroup.add(mountRing);

    const lensBarrel = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.036, 0.037, 0.088, 20)),
      cameraMetalMat,
    );
    lensBarrel.rotation.x = Math.PI * 0.5;
    lensBarrel.position.set(0.008, 0.046, 0.084);
    lensBarrel.castShadow = true;
    camGroup.add(lensBarrel);

    const lensGlass = new THREE.Mesh(
      track(new THREE.CircleGeometry(0.029, 18)),
      track(
        new THREE.MeshPhysicalMaterial({
          color: 0x163858,
          roughness: 0.05,
          metalness: 0.15,
          clearcoat: 1.0,
        }),
      ),
    );
    lensGlass.position.set(0.008, 0.046, 0.129);
    camGroup.add(lensGlass);

    const camHit = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.28, 0.22, 0.28)),
      track(
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      ),
    );
    camHit.position.set(0, 0.07, 0.05);
    camGroup.add(camHit);

    return { camGroup, cameraTargets: [camHit, camBody, lensBarrel] };
  };
  const cameraRig = buildCameraUnit(0.02, 0.68, -2.18);
  group.add(cameraRig.camGroup);

  // Articulated Architect Task Lamp on left back corner of desk (-0.64 Z)
  const lampGroup = new THREE.Group();
  lampGroup.position.set(0.18, deskY, -0.66);

  const lampFoot = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.085, 0.095, 0.024, 16)),
    metalBlackMat,
  );
  lampFoot.position.y = 0.012;
  lampGroup.add(lampFoot);

  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, 0),
    new THREE.Vector3(0.05, 0.34, -0.05),
    new THREE.Vector3(-0.18, 0.58, 0.12),
  ]);
  const armTube = new THREE.Mesh(
    track(new THREE.TubeGeometry(armCurve, 14, 0.011, 8, false)),
    metalBlackMat,
  );
  lampGroup.add(armTube);

  const shadeGroup = new THREE.Group();
  shadeGroup.position.set(-0.2, 0.55, 0.14);
  shadeGroup.rotation.set(0.32, 0, 0.52);

  const shade = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.095, 0.14, 18, 1, true)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0x1b1e25,
        roughness: 0.45,
        metalness: 0.65,
        side: THREE.DoubleSide,
      }),
    ),
  );
  shadeGroup.add(shade);

  const bulb = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.036, 12, 10)),
    bulbEmissiveMat,
  );
  bulb.position.y = -0.035;
  shadeGroup.add(bulb);
  lampGroup.add(shadeGroup);
  group.add(lampGroup);

  // Focused practical warm amber SpotLight from task lamp illuminating Pearlin, keyboard & desk!
  const deskLampLight = new THREE.SpotLight(0xffb45e, 10.5, 5.2, Math.PI * 0.34, 0.58, 1.35);
  deskLampLight.position.set(-0.02, deskY + 0.52, -0.5);
  deskLampLight.target.position.set(-0.18, deskY, 0.06);
  deskLampLight.castShadow = true;
  deskLampLight.shadow.mapSize.set(1024, 1024);
  deskLampLight.shadow.bias = -0.0004;
  group.add(deskLampLight);
  group.add(deskLampLight.target);

  return {
    group,
    deskLampLight,
    computerTargets: [monChassis, monScreen],
    cameraTargets: cameraRig.cameraTargets,
    monitorScreenMat: monScreenMat,
    setCameraHighlight: (active: boolean) => {
      cameraMetalMat.emissive.setHex(active ? 0x6b4b1e : 0x000000);
      cameraMetalMat.emissiveIntensity = active ? 0.65 : 0;
    },
  };
}

/**
 * Sinuous pleated translucent curtain drape built with displaced plane vertices (NO blown-out flat slabs!).
 */
export function buildPleatedCurtainMesh(
  track: TrackFn,
  w: number,
  h: number,
  curtainTex: THREE.Texture,
): THREE.Mesh {
  const geo = track(new THREE.PlaneGeometry(w, h, 24, 4));
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const fold = Math.sin((x / w) * Math.PI * 10) * 0.055;
    // Slight natural flare wider toward floor hem
    const hemFlare = (0.5 - y / h) * 0.025;
    pos.setZ(i, fold + hemFlare);
  }
  geo.computeVertexNormals();

  const mat = track(
    new THREE.MeshStandardMaterial({
      map: curtainTex,
      color: 0xd8d5ce,
      roughness: 0.92,
      metalness: 0.0,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
    }),
  );

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Bird-of-Paradise sculptural indoor plant with curved arching botanical fronds in tapered stoneware pot.
 */
export function buildSculpturalPlant(
  track: TrackFn,
  foliageMat: THREE.Material,
  potHex = 0x8e867c,
  scale = 1.0,
): THREE.Group {
  const group = new THREE.Group();

  const potPts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.14 * scale, 0.01 * scale),
    new THREE.Vector2(0.18 * scale, 0.19 * scale),
    new THREE.Vector2(0.17 * scale, 0.34 * scale),
    new THREE.Vector2(0.155 * scale, 0.34 * scale),
    new THREE.Vector2(0.001, 0.31 * scale),
  ];
  const pot = new THREE.Mesh(
    track(new THREE.LatheGeometry(potPts, 18)),
    track(new THREE.MeshStandardMaterial({ color: potHex, roughness: 0.86 })),
  );
  pot.castShadow = true;
  pot.receiveShadow = true;
  group.add(pot);

  const soil = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.15 * scale, 14)),
    track(new THREE.MeshStandardMaterial({ color: 0x231b15, roughness: 0.95 })),
  );
  soil.rotation.x = -Math.PI * 0.5;
  soil.position.y = 0.31 * scale;
  group.add(soil);

  // Arching stems & gracefully curved leaf paddles
  const leafGeo = track(new THREE.PlaneGeometry(0.24 * scale, 0.54 * scale, 2, 6));
  const lPos = leafGeo.attributes.position;
  for (let i = 0; i < lPos.count; i++) {
    const ly = lPos.getY(i);
    const frac = (ly + 0.27 * scale) / (0.54 * scale); // 0 bottom .. 1 tip
    // Natural outward bow droop along leaf length
    lPos.setZ(i, Math.sin(frac * Math.PI) * 0.06 * scale - frac * frac * 0.08 * scale);
  }
  leafGeo.computeVertexNormals();

  const stemMat = track(
    new THREE.MeshStandardMaterial({ color: 0x2e4e2d, roughness: 0.78 }),
  );

  for (let i = 0; i < 8; i++) {
    const yaw = (i / 8) * Math.PI * 2 + (i % 2) * 0.25;
    const tilt = 0.32 + (i % 3) * 0.14;
    const h = (0.42 + (i % 3) * 0.16) * scale;

    const stemPivot = new THREE.Group();
    stemPivot.position.y = 0.3 * scale;
    stemPivot.rotation.y = yaw;
    stemPivot.rotation.x = tilt;

    const stem = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.011 * scale, 0.016 * scale, h, 8)),
      stemMat,
    );
    stem.position.y = h * 0.5;
    stemPivot.add(stem);

    const blade = new THREE.Mesh(leafGeo, foliageMat);
    blade.position.y = h + 0.22 * scale;
    blade.rotation.x = 0.32;
    blade.castShadow = true;
    stemPivot.add(blade);

    group.add(stemPivot);
  }

  return group;
}
