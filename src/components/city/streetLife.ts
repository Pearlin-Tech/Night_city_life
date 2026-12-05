import * as THREE from "three";

export type PedestrianActor = {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  walking: boolean;
  speed: number;
  axis: "z" | "x";
  dir: 1 | -1;
  minCoord: number;
  maxCoord: number;
  startCoord: number;
  phaseOffset: number;
};

export type TrackFn = <T extends { dispose: () => void }>(item: T) => T;

/**
 * Builds a cantilevered New York-style intersection traffic signal mast arm
 * with 3-aspect vertical red/amber/green signal heads and pedestrian box.
 */
export function buildTrafficSignalArm(
  x: number,
  z: number,
  armExtendX: number,
  litAspect: "red" | "green",
  shadowTex: THREE.Texture,
  track: TrackFn,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0.22, z);

  const poleMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1a2029,
      roughness: 0.45,
      metalness: 0.72,
    }),
  );

  // Fluted cast-iron octagonal base & mast pole
  const base = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.2, 0.27, 0.75, 8)),
    poleMat,
  );
  base.position.y = 0.375;
  base.castShadow = true;
  g.add(base);

  const shaft = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.11, 0.16, 5.4, 10)),
    poleMat,
  );
  shaft.position.y = 3.05;
  shaft.castShadow = true;
  g.add(shaft);

  // Horizontal cantilevered signal arm reaching over travel lanes
  const armLen = Math.abs(armExtendX);
  const armDir = Math.sign(armExtendX);
  const arm = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.065, 0.095, armLen, 8)),
    poleMat,
  );
  arm.rotation.z = Math.PI * 0.5;
  arm.position.set(armDir * (armLen * 0.5), 5.6, 0);
  arm.castShadow = true;
  g.add(arm);

  // Helper to mount a 3-lens traffic signal housing
  const darkHousingMat = track(
    new THREE.MeshStandardMaterial({ color: 0x14181f, roughness: 0.55 }),
  );
  const addSignalHead = (hx: number, hy: number) => {
    const housing = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.32, 0.92, 0.28)),
      darkHousingMat,
    );
    housing.position.set(hx, hy, 0);
    g.add(housing);

    const lensColors: Array<{ y: number; active: boolean; hex: number }> = [
      { y: 0.28, active: litAspect === "red", hex: 0xe6463c },
      { y: 0.0, active: false, hex: 0x2a2414 },
      { y: -0.28, active: litAspect === "green", hex: 0x3ec47c },
    ];
    for (const lens of lensColors) {
      const mat = lens.active
        ? track(new THREE.MeshBasicMaterial({ color: lens.hex }))
        : track(
            new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.4 }),
          );
      const disc = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.095, 0.095, 0.05, 12)),
        mat,
      );
      disc.rotation.x = Math.PI * 0.5;
      disc.position.set(hx, hy + lens.y, 0.14);
      g.add(disc);
    }
  };

  addSignalHead(armDir * (armLen * 0.52), 5.15);
  addSignalHead(armDir * (armLen * 0.88), 5.15);

  // Pedestrian "walk / wait" signal box mounted lower on the mast
  const pedBox = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.28, 0.34, 0.24)),
    darkHousingMat,
  );
  pedBox.position.set(armDir * 0.22, 2.55, 0.14);
  g.add(pedBox);

  const pedLight = new THREE.Mesh(
    track(
      new THREE.PlaneGeometry(0.14, 0.18),
    ),
    track(
      new THREE.MeshBasicMaterial({
        color: litAspect === "red" ? 0xf2ede4 : 0xd96a3b,
      }),
    ),
  );
  pedLight.position.set(armDir * 0.22, 2.55, 0.265);
  g.add(pedLight);

  // Subtle contact shadow under base
  const shadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.85, 0.85)),
    track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
      }),
    ),
  );
  shadow.rotation.x = -Math.PI * 0.5;
  shadow.position.y = 0.01;
  g.add(shadow);

  return g;
}

/**
 * Builds a classic dark steel New York sidewalk scaffolding / storefront shed overhang
 * along a right-hand block (seen in the NYC street reference photo foreground right).
 */
export function buildSidewalkCanopyShed(
  xCenter: number,
  zStart: number,
  zEnd: number,
  track: TrackFn,
): THREE.Group {
  const g = new THREE.Group();
  const len = Math.abs(zEnd - zStart);
  const zMid = (zStart + zEnd) * 0.5;

  const steelMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1c2838,
      roughness: 0.6,
      metalness: 0.45,
    }),
  );
  const deckMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x202c3d,
      roughness: 0.72,
      metalness: 0.28,
    }),
  );

  // Overhead fascia parapet deck
  const roof = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.6, 0.58, len)),
    deckMat,
  );
  roof.position.set(xCenter, 4.15, zMid);
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  // Clean vertical pipe columns on sidewalk
  for (let z = Math.min(zStart, zEnd) + 0.8; z <= Math.max(zStart, zEnd) - 0.8; z += 4.2) {
    for (const px of [xCenter - 1.55, xCenter + 1.55]) {
      const col = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.06, 0.06, 3.65, 8)),
        steelMat,
      );
      col.position.set(px, 2.05, z);
      col.castShadow = true;
      g.add(col);
    }
    // Restrained warm under-shed ceiling fixture bulb
    const lightStrip = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.7, 0.04, 0.14)),
      track(new THREE.MeshBasicMaterial({ color: 0xf6cf92 })),
    );
    lightStrip.position.set(xCenter, 3.84, z);
    g.add(lightStrip);
  }

  return g;
}

/**
 * Builds slim dark leafless urban curb trees tucked neatly inside steel tree pits.
 */
export function buildWinterStreetTree(
  x: number,
  z: number,
  scale: number,
  track: TrackFn,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0.22, z);

  const barkMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1d1b1e, roughness: 0.92 }),
  );
  const pitMat = track(
    new THREE.MeshStandardMaterial({ color: 0x252d3a, roughness: 0.85 }),
  );

  const guard = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.1, 0.12, 1.1)),
    pitMat,
  );
  guard.position.y = 0.06;
  g.add(guard);

  const trunk = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.08 * scale, 0.14 * scale, 2.8 * scale, 7)),
    barkMat,
  );
  trunk.position.y = 1.4 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const branchSpecs = [
    { rx: 0.45, rz: 0.42, h: 1.9, y: 2.6 },
    { rx: -0.38, rz: -0.46, h: 1.7, y: 2.7 },
    { rx: 0.25, rz: -0.42, h: 1.5, y: 2.9 },
    { rx: -0.32, rz: 0.35, h: 1.6, y: 3.0 },
  ];
  for (const b of branchSpecs) {
    const branch = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.025 * scale, 0.055 * scale, b.h * scale, 6)),
      barkMat,
    );
    branch.position.y = b.y * scale;
    branch.rotation.set(b.rx, 0, b.rz);
    g.add(branch);
  }

  return g;
}

/**
 * Builds a grounded human-scale nocturnal pedestrian silhouette (1.68m - 1.82m tall)
 * with varied wool coat / jacket silhouettes, natural head/collar/limb hierarchy,
 * subtle bag accessory, and floor contact shadow—avoiding uncanny faces or stiff boxes.
 */
export function buildPedestrian(
  cfg: {
    x: number;
    z: number;
    coatHex: number;
    trouserHex: number;
    heightScale: number;
    hasBag?: boolean;
    walking: boolean;
    speed?: number;
    axis?: "z" | "x";
    dir?: 1 | -1;
    minCoord?: number;
    maxCoord?: number;
    phaseOffset?: number;
    standingYaw?: number;
  },
  shadowTex: THREE.Texture,
  track: TrackFn,
): PedestrianActor {
  const g = new THREE.Group();
  g.position.set(cfg.x, 0.22, cfg.z);
  g.scale.setScalar(cfg.heightScale);

  const coatMat = track(
    new THREE.MeshStandardMaterial({
      color: cfg.coatHex,
      roughness: 0.84,
      metalness: 0.04,
    }),
  );
  const trouserMat = track(
    new THREE.MeshStandardMaterial({
      color: cfg.trouserHex,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  const headMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b322e,
      roughness: 0.78,
    }),
  );
  const hairMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x161820,
      roughness: 0.85,
    }),
  );

  // Ground contact shadow ellipse on sidewalk directly under shoes
  const shadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.62, 0.55)),
    track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      }),
    ),
  );
  shadow.rotation.x = -Math.PI * 0.5;
  shadow.position.y = 0.012;
  g.add(shadow);

  // Legs with hip pivot at y = 0.86m for natural pendulum stride
  const createLeg = (xOffset: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.86, 0);

    const upperLeg = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.072, 0.056, 0.46, 10)),
      trouserMat,
    );
    upperLeg.position.y = -0.23;
    upperLeg.castShadow = true;
    legPivot.add(upperLeg);

    const lowerLeg = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.054, 0.042, 0.4, 10)),
      trouserMat,
    );
    lowerLeg.position.y = -0.64;
    legPivot.add(lowerLeg);

    const shoe = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.095, 0.06, 0.2)),
      hairMat,
    );
    shoe.position.set(0, -0.83, 0.04);
    legPivot.add(shoe);

    return legPivot;
  };

  const leftLeg = createLeg(-0.088);
  const rightLeg = createLeg(0.088);
  g.add(leftLeg, rightLeg);

  // Tailored torso coat (tapered shoulder-to-hem silhouette)
  const coatTorso = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.155, 0.185, 0.62, 12)),
    coatMat,
  );
  coatTorso.scale.set(1.22, 1.0, 0.76);
  coatTorso.position.y = 1.15;
  coatTorso.castShadow = true;
  g.add(coatTorso);

  // Subtle neck collar / scarf wrap
  const collar = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.085, 0.115, 0.1, 10)),
    hairMat,
  );
  collar.position.y = 1.48;
  g.add(collar);

  // Smooth anatomical silhouette head + dark hair crown (no uncanny facial detail)
  const head = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.1, 12, 12)),
    headMat,
  );
  head.scale.set(0.92, 1.06, 0.96);
  head.position.y = 1.62;
  head.castShadow = true;
  g.add(head);

  const hair = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.104, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    hairMat,
  );
  hair.position.set(0, 1.63, -0.01);
  hair.rotation.x = -0.22;
  g.add(hair);

  // Articulated arms pivoted at shoulders (y = 1.41)
  const createArm = (xOffset: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOffset, 1.41, 0);

    const sleeve = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.054, 0.042, 0.54, 9)),
      coatMat,
    );
    sleeve.position.y = -0.26;
    sleeve.castShadow = true;
    armPivot.add(sleeve);

    return armPivot;
  };

  const leftArm = createArm(-0.225);
  const rightArm = createArm(0.225);
  g.add(leftArm, rightArm);

  if (cfg.hasBag) {
    const bag = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.11, 0.24, 0.28)),
      hairMat,
    );
    bag.position.set(0.23, 0.92, -0.02);
    g.add(bag);
  }

  if (!cfg.walking && cfg.standingYaw !== undefined) {
    g.rotation.y = cfg.standingYaw;
  } else if (cfg.axis === "x") {
    g.rotation.y = cfg.dir === 1 ? Math.PI * 0.5 : -Math.PI * 0.5;
  } else {
    g.rotation.y = cfg.dir === 1 ? 0 : Math.PI;
  }

  return {
    group: g,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    walking: cfg.walking,
    speed: cfg.speed ?? 1.05,
    axis: cfg.axis ?? "z",
    dir: cfg.dir ?? -1,
    minCoord: cfg.minCoord ?? -45,
    maxCoord: cfg.maxCoord ?? 35,
    startCoord: cfg.axis === "x" ? cfg.x : cfg.z,
    phaseOffset: cfg.phaseOffset ?? 0,
  };
}
