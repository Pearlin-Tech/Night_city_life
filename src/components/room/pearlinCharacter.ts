import * as THREE from "three";

export type PearlinCharacterHandle = {
  group: THREE.Group;
  characterTargets: THREE.Object3D[];
  setHighlighted: (active: boolean) => void;
  update: (sec: number) => void;
};

/**
 * Helper to create a smooth organically tapered limb mesh between local y=0 and y=-length
 * with round hemispherical caps so joints blend seamlessly into spheres.
 */
function createSmoothLimbGeo(
  topR: number,
  midR: number,
  botR: number,
  length: number,
  radialSegments = 16,
): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.001, 0.015),
    new THREE.Vector2(topR * 0.92, -length * 0.02),
    new THREE.Vector2(topR, -length * 0.16),
    new THREE.Vector2(midR, -length * 0.52),
    new THREE.Vector2(botR, -length * 0.88),
    new THREE.Vector2(botR * 0.86, -length * 0.98),
    new THREE.Vector2(0.001, -length - 0.012),
  ];
  return new THREE.LatheGeometry(pts, radialSegments);
}

/**
 * Builds the seated 3D character modeled carefully from Pearlin Dadhania's reference photos:
 * - Warm golden-brown South Asian skin tone
 * - Thick jet-black side-swept natural hairstyle (voluminous front wave + neatly tapered sides/back)
 * - Signature slim matte-black geometric aviator / double-bridge glasses
 * - Heavyweight stone-white crewneck T-shirt with seamless shoulder-to-sleeve drape
 * - Tailored dark charcoal chinos + sleek curved low-top white sneakers
 * - Matte-black square wristwatch (left) & braided red-gold kalava thread (right)
 */
export function buildSeatedPearlinCharacter(
  track: <T extends { dispose: () => void }>(item: T) => T,
): PearlinCharacterHandle {
  const root = new THREE.Group();

  const skinMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xba8058,
      roughness: 0.6,
      metalness: 0.02,
    }),
  );
  const teeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6e2da,
      roughness: 0.94,
      metalness: 0.0,
    }),
  );
  const teeRibMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd6d1c8,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  const pantsMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e2738,
      roughness: 0.84,
      metalness: 0.04,
    }),
  );
  const hairMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x13141a,
      roughness: 0.78,
      metalness: 0.06,
    }),
  );
  const glassesFrameMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x12141b,
      roughness: 0.35,
      metalness: 0.72,
    }),
  );
  const glassesLensMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xdce8ff,
      roughness: 0.05,
      metalness: 0.0,
      transparent: true,
      opacity: 0.25,
      clearcoat: 1.0,
    }),
  );
  const shoeMat = track(
    new THREE.MeshStandardMaterial({ color: 0xe6e7ec, roughness: 0.62 }),
  );
  const soleMat = track(
    new THREE.MeshStandardMaterial({ color: 0xc2c6cf, roughness: 0.82 }),
  );
  const watchCaseMat = track(
    new THREE.MeshStandardMaterial({ color: 0x14171f, roughness: 0.35, metalness: 0.72 }),
  );
  const watchFaceMat = track(
    new THREE.MeshStandardMaterial({ color: 0x2a3e5e, roughness: 0.25, metalness: 0.2 }),
  );
  const kalavaRedMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd14228, roughness: 0.85 }),
  );
  const kalavaGoldMat = track(
    new THREE.MeshStandardMaterial({ color: 0xe5ac34, roughness: 0.8 }),
  );

  const seatY = 0.48;

  // --- 1. LOWER BODY (Seated Pelvis, Thighs, Calves & Molded Sneakers on Oak Floor) ---
  const pelvisGeo = track(new THREE.SphereGeometry(0.165, 18, 14));
  pelvisGeo.scale(1.12, 0.7, 0.96);
  const pelvis = new THREE.Mesh(pelvisGeo, pantsMat);
  pelvis.position.set(0, seatY + 0.02, 0);
  pelvis.castShadow = true;
  root.add(pelvis);

  const thighGeo = track(createSmoothLimbGeo(0.088, 0.078, 0.064, 0.42, 16));
  const calfGeo = track(createSmoothLimbGeo(0.065, 0.056, 0.042, 0.42, 14));

  // Single-piece curved sneaker shape (no rectangular slab underneath!)
  const sneakerShape = new THREE.Shape();
  sneakerShape.moveTo(-0.045, -0.02);
  sneakerShape.lineTo(0.045, -0.02);
  sneakerShape.quadraticCurveTo(0.052, 0.14, 0.024, 0.195);
  sneakerShape.quadraticCurveTo(0, 0.215, -0.024, 0.195);
  sneakerShape.quadraticCurveTo(-0.052, 0.14, -0.045, -0.02);

  const sneakerSoleGeo = track(
    new THREE.ExtrudeGeometry(sneakerShape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.004,
      bevelSegments: 2,
    }),
  );
  sneakerSoleGeo.rotateX(Math.PI * 0.5);

  const sneakerVampGeo = track(new THREE.SphereGeometry(0.048, 14, 12));
  sneakerVampGeo.scale(0.96, 0.82, 2.05);

  for (const side of [-1, 1] as const) {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.112, seatY + 0.03, 0.03);

    const thigh = new THREE.Mesh(thighGeo, pantsMat);
    thigh.rotation.x = -Math.PI * 0.46;
    thigh.rotation.z = side * -0.04;
    thigh.castShadow = true;
    legGroup.add(thigh);

    const knee = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.064, 14, 12)),
      pantsMat,
    );
    knee.position.set(side * 0.018, -0.048, 0.41);
    legGroup.add(knee);

    const calf = new THREE.Mesh(calfGeo, pantsMat);
    calf.position.set(side * 0.018, -0.052, 0.41);
    calf.rotation.x = -0.08;
    calf.castShadow = true;
    legGroup.add(calf);

    const footGroup = new THREE.Group();
    footGroup.position.set(side * 0.018, -0.472, 0.435);
    footGroup.rotation.y = side * 0.06;

    const sole = new THREE.Mesh(sneakerSoleGeo, soleMat);
    sole.position.set(0, 0.028, 0.0);
    footGroup.add(sole);

    const upper = new THREE.Mesh(sneakerVampGeo, shoeMat);
    upper.position.set(0, 0.056, 0.065);
    upper.castShadow = true;
    footGroup.add(upper);

    legGroup.add(footGroup);
    root.add(legGroup);
  }

  // --- 2. UPPER TORSO & SEAMLESS TEE SILHOUETTE ---
  const spineGroup = new THREE.Group();
  spineGroup.position.set(0, seatY + 0.03, -0.015);
  spineGroup.rotation.x = 0.14;
  root.add(spineGroup);

  const torsoPts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.156, 0.015),
    new THREE.Vector2(0.144, 0.14),
    new THREE.Vector2(0.16, 0.3),
    new THREE.Vector2(0.175, 0.43),
    new THREE.Vector2(0.09, 0.48),
    new THREE.Vector2(0.001, 0.49),
  ];
  const torsoGeo = track(new THREE.LatheGeometry(torsoPts, 24));
  torsoGeo.scale(1.18, 1.0, 0.72);
  const torso = new THREE.Mesh(torsoGeo, teeMat);
  torso.castShadow = true;
  torso.receiveShadow = true;
  spineGroup.add(torso);

  const hemRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.153, 0.014, 8, 24)),
    teeRibMat,
  );
  hemRing.rotation.x = Math.PI * 0.5;
  hemRing.scale.set(1.18, 0.74, 1);
  hemRing.position.y = 0.02;
  spineGroup.add(hemRing);

  const yokeGeo = track(new THREE.SphereGeometry(0.112, 18, 14));
  yokeGeo.scale(1.94, 0.68, 1.04);
  const yoke = new THREE.Mesh(yokeGeo, teeMat);
  yoke.position.set(0, 0.415, 0);
  yoke.castShadow = true;
  spineGroup.add(yoke);

  const collarRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.066, 0.014, 10, 20)),
    teeRibMat,
  );
  collarRing.rotation.x = Math.PI * 0.52;
  collarRing.position.set(0, 0.478, 0.012);
  spineGroup.add(collarRing);

  // Tapered neck nested into crewneck collar without hard cutoff
  const neck = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.044, 0.056, 0.125, 16)),
    skinMat,
  );
  neck.position.set(0, 0.52, 0.006);
  spineGroup.add(neck);

  // --- 3. CONTINUOUS SEAMLESS CURVED ARMS + WRISTWATCH + KALAVA THREAD ---
  const shoulderCapGeo = track(new THREE.SphereGeometry(0.055, 16, 12));
  const sleeveTubeGeo = track(createSmoothLimbGeo(0.056, 0.055, 0.052, 0.17, 16));
  const elbowSphereGeo = track(new THREE.SphereGeometry(0.039, 14, 12));
  const handGeo = track(new THREE.SphereGeometry(0.03, 12, 10));
  handGeo.scale(1.15, 0.55, 1.45);

  for (const side of [-1, 1] as const) {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.168, 0.405, 0.0);

    // Shoulder ball recessed cleanly INSIDE torso yoke so no ball bump highlights appear
    const shoulderCap = new THREE.Mesh(shoulderCapGeo, teeMat);
    shoulderCap.castShadow = true;
    armPivot.add(shoulderCap);

    // Relaxed T-shirt short sleeve descending along bicep curve
    const sleeveDir = new THREE.Vector3(side * 0.055, -0.145, 0.085);
    const sleeve = new THREE.Mesh(sleeveTubeGeo, teeMat);
    sleeve.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, -1, 0),
      sleeveDir.clone().normalize(),
    );
    sleeve.castShadow = true;
    armPivot.add(sleeve);

    // Seamless continuous skin curve from deep inside sleeve -> elbow -> desk wrist!
    const armOrigin = sleeveDir.clone().multiplyScalar(0.55);
    const elbowPt = new THREE.Vector3(side * 0.078, -0.225, 0.155);
    const wristPt = new THREE.Vector3(side * 0.025, -0.228, 0.395);

    const armCurve = new THREE.CatmullRomCurve3([armOrigin, elbowPt, wristPt]);
    const armSkin = new THREE.Mesh(
      track(new THREE.TubeGeometry(armCurve, 20, 0.037, 14, false)),
      skinMat,
    );
    armSkin.castShadow = true;
    armPivot.add(armSkin);

    // Soft elbow joint sphere + hand cushion at wrist tip
    const elbowJoint = new THREE.Mesh(elbowSphereGeo, skinMat);
    elbowJoint.position.copy(elbowPt);
    armPivot.add(elbowJoint);

    if (side === -1) {
      // Left wrist matte smartwatch
      const band = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.037, 0.0055, 8, 16)),
        watchCaseMat,
      );
      band.position.copy(wristPt).add(new THREE.Vector3(0, 0, -0.022));
      armPivot.add(band);

      const dial = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.024, 0.011, 0.028)),
        watchFaceMat,
      );
      dial.position.copy(wristPt).add(new THREE.Vector3(0, 0.036, -0.022));
      armPivot.add(dial);
    } else {
      // Right wrist crimson & golden kalava thread
      const tRed = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.036, 0.0042, 6, 16)),
        kalavaRedMat,
      );
      tRed.position.copy(wristPt).add(new THREE.Vector3(0, 0, -0.022));
      armPivot.add(tRed);
      const tGold = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.036, 0.0032, 6, 16)),
        kalavaGoldMat,
      );
      tGold.position.copy(wristPt).add(new THREE.Vector3(0, 0, -0.015));
      armPivot.add(tGold);
    }

    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.copy(wristPt).add(new THREE.Vector3(0, -0.006, 0.03));
    armPivot.add(hand);

    spineGroup.add(armPivot);
  }

  // --- 4. SCULPTED HEAD, TEXTURED SWEPT HAIR & MATTE-BLACK AVIATOR GLASSES ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.59, 0.028);
  // Subtle natural angle toward monitor & 3/4 view so glasses & swept hair silhouette read clearly
  headGroup.rotation.set(0.06, -0.14, 0);
  spineGroup.add(headGroup);

  const craniumGeo = track(new THREE.SphereGeometry(0.097, 22, 18));
  craniumGeo.scale(0.92, 1.12, 1.02);
  const cranium = new THREE.Mesh(craniumGeo, skinMat);
  cranium.position.y = 0.055;
  cranium.castShadow = true;
  headGroup.add(cranium);

  const jawGeo = track(new THREE.SphereGeometry(0.072, 16, 12));
  jawGeo.scale(0.88, 0.72, 0.96);
  const jaw = new THREE.Mesh(jawGeo, skinMat);
  jaw.position.set(0, 0.006, 0.026);
  headGroup.add(jaw);

  const nose = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.015, 0.038, 10)),
    skinMat,
  );
  nose.rotation.x = Math.PI * 0.36;
  nose.position.set(0, 0.048, 0.102);
  headGroup.add(nose);

  const earGeo = track(new THREE.SphereGeometry(0.018, 10, 10));
  earGeo.scale(0.45, 1.15, 0.72);
  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(side * 0.088, 0.048, -0.005);
    headGroup.add(ear);
  }

  const browGeo = track(new THREE.BoxGeometry(0.03, 0.007, 0.012));
  const irisGeo = track(new THREE.SphereGeometry(0.0085, 8, 8));
  for (const side of [-1, 1] as const) {
    const brow = new THREE.Mesh(browGeo, hairMat);
    brow.position.set(side * 0.034, 0.082, 0.091);
    brow.rotation.z = side * -0.07;
    headGroup.add(brow);

    const eye = new THREE.Mesh(irisGeo, hairMat);
    eye.position.set(side * 0.033, 0.066, 0.092);
    headGroup.add(eye);
  }

  // Layered thick natural side-swept hair strands (sculpted tubes wrapping crown -> forehead -> tapered back)
  const hairBaseGeo = track(new THREE.SphereGeometry(0.099, 20, 16));
  hairBaseGeo.scale(0.95, 0.98, 1.04);
  const hairBase = new THREE.Mesh(hairBaseGeo, hairMat);
  hairBase.position.set(0, 0.082, -0.014);
  headGroup.add(hairBase);

  const waveDefs: Array<[THREE.Vector3[], number]> = [
    [
      [
        new THREE.Vector3(-0.075, 0.098, 0.048),
        new THREE.Vector3(-0.018, 0.136, 0.074),
        new THREE.Vector3(0.048, 0.128, 0.07),
        new THREE.Vector3(0.082, 0.092, 0.04),
      ],
      0.027,
    ],
    [
      [
        new THREE.Vector3(-0.068, 0.122, 0.008),
        new THREE.Vector3(-0.01, 0.156, 0.022),
        new THREE.Vector3(0.056, 0.144, 0.018),
        new THREE.Vector3(0.086, 0.104, -0.012),
      ],
      0.028,
    ],
    [
      [
        new THREE.Vector3(-0.056, 0.13, -0.048),
        new THREE.Vector3(0.0, 0.148, -0.062),
        new THREE.Vector3(0.062, 0.12, -0.055),
      ],
      0.032,
    ],
  ];
  for (const [pts, radius] of waveDefs) {
    const lock = new THREE.Mesh(
      track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, radius, 10, false)),
      hairMat,
    );
    lock.castShadow = true;
    headGroup.add(lock);
  }

  // Tapered nape locks hugging back neck cleanly
  const napeHairGeo = track(new THREE.SphereGeometry(0.082, 16, 12));
  napeHairGeo.scale(0.92, 0.98, 0.8);
  const napeHair = new THREE.Mesh(napeHairGeo, hairMat);
  napeHair.position.set(0, 0.045, -0.048);
  headGroup.add(napeHair);

  for (const side of [-1, 1] as const) {
    const sideBurn = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.011, 0.042, 0.022)),
      hairMat,
    );
    sideBurn.position.set(side * 0.085, 0.068, 0.018);
    headGroup.add(sideBurn);
  }

  // Signature Slim Matte-Black Double-Bridge Geometric Glasses
  const glassesZ = 0.105;
  const upperBar = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.003, 0.003, 0.098, 8)),
    glassesFrameMat,
  );
  upperBar.rotation.z = Math.PI * 0.5;
  upperBar.position.set(0, 0.08, glassesZ + 0.002);
  headGroup.add(upperBar);

  const noseBridge = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.0025, 0.0025, 0.024, 8)),
    glassesFrameMat,
  );
  noseBridge.rotation.z = Math.PI * 0.5;
  noseBridge.position.set(0, 0.068, glassesZ + 0.002);
  headGroup.add(noseBridge);

  const rimGeo = track(new THREE.TorusGeometry(0.0215, 0.0034, 8, 16));
  const lensGeo = track(new THREE.CircleGeometry(0.02, 16));
  const templeGeo = track(new THREE.BoxGeometry(0.004, 0.0045, 0.11));

  for (const side of [-1, 1] as const) {
    const rim = new THREE.Mesh(rimGeo, glassesFrameMat);
    rim.scale.set(1.16, 0.94, 1);
    rim.position.set(side * 0.034, 0.066, glassesZ);
    headGroup.add(rim);

    const lens = new THREE.Mesh(lensGeo, glassesLensMat);
    lens.scale.set(1.14, 0.92, 1);
    lens.position.set(side * 0.034, 0.066, glassesZ + 0.001);
    headGroup.add(lens);

    const temple = new THREE.Mesh(templeGeo, glassesFrameMat);
    temple.position.set(side * 0.066, 0.072, 0.048);
    temple.rotation.y = side * -0.22;
    headGroup.add(temple);
  }

  return {
    group: root,
    characterTargets: [torso, cranium],
    setHighlighted: (active: boolean) => {
      teeMat.emissive.setHex(active ? 0x2b2012 : 0x000000);
      teeMat.emissiveIntensity = active ? 0.35 : 0;
    },
    update: (sec: number) => {
      spineGroup.rotation.x = 0.14 + Math.sin(sec * 1.15) * 0.008;
      headGroup.rotation.y = -0.14 + Math.sin(sec * 0.42) * 0.03;
      headGroup.rotation.x = 0.06 + Math.sin(sec * 0.85) * 0.01;
    },
  };
}
