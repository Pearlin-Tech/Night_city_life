import * as THREE from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export type Box = [number, number, number, number]; // minX, minZ, maxX, maxZ
export type Layout = {
  colliders: Box[];
  doors: { building: number; x: number; z: number }[];
  lamps: [number, number][];
  interact: { type: "vending" | "bench" | "signal" | "taxi"; x: number; z: number }[];
  signals: [number, number, number][];
  rooms: { clues: [number, number, number][]; npc: [number, number, number]; solids: Box[] }[];
};

export async function loadAssets(onProgress: (pct: number) => void) {
  const draco = new DRACOLoader().setDecoderPath("/draco/");
  const loader = new GLTFLoader().setDRACOLoader(draco);
  const done = [0, 0, 0];
  const glb = (name: string, i: number) =>
    loader.loadAsync(`/models/${name}.glb`, (e) => {
      done[i] = e.total ? e.loaded / e.total : 0.5;
      onProgress(Math.round(((done[0] + done[1] + done[2]) / 3) * 100));
    });
  const [city, interiors, actors, layout] = await Promise.all([
    glb("city", 0),
    glb("interiors", 1),
    glb("actors", 2),
    fetch("/models/layout.json").then((r) => r.json() as Promise<Layout>),
  ]);
  draco.dispose();
  return { city: city.scene, interiors: interiors.scene, actors: actors.scene, layout };
}

export function radialTexture(inner: string, outer = "rgba(0,0,0,0)") {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, inner);
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function glowSprite(color: string, size: number) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: radialTexture(color), blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  s.scale.setScalar(size);
  return s;
}

/** Named limbs of a figure built by blender/build_city.py. */
export function rig(root: THREE.Object3D) {
  const get = (s: string) => root.getObjectByName(`${root.name}_${s}`)!;
  return {
    root,
    torso: get("torso"),
    head: get("head"),
    armL: get("armL"),
    armR: get("armR"),
    legL: get("legL"),
    legR: get("legR"),
  };
}
export type Rig = ReturnType<typeof rig>;

export function walkCycle(r: Rig, phase: number, amount: number) {
  const s = Math.sin(phase) * 0.75 * amount;
  r.legL.rotation.x = s;
  r.legR.rotation.x = -s;
  r.armL.rotation.x = -s * 0.8;
  r.armR.rotation.x = s * 0.8;
  r.torso.rotation.x = 0.12 * amount;
}
