import * as THREE from "three";
import { glowSprite } from "./assets";

/** Small rifts open on the street; their wisps are dispelled with the lantern pulse. */
export class Rifts {
  private gate = new THREE.Group();
  private wisps: { g: THREE.Group; phase: number; alive: boolean }[] = [];
  private rings: { m: THREE.Mesh; t: number }[] = [];
  private timer = 9;
  active = false;

  constructor(private scene: THREE.Object3D) {
    const violet = new THREE.MeshBasicMaterial({ color: "#a878ff" });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 40), violet);
    const core = new THREE.Mesh(
      new THREE.CircleGeometry(0.95, 40),
      new THREE.MeshBasicMaterial({ color: "#1a0838", transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
    );
    this.gate.add(ring, core, glowSprite("rgba(150,90,255,0.6)", 3.6));
    this.gate.visible = false;
    scene.add(this.gate);

    const body = new THREE.IcosahedronGeometry(0.2, 0);
    const shade = new THREE.MeshBasicMaterial({ color: "#2a1050" });
    const eye = new THREE.MeshBasicMaterial({ color: "#ff5fd2" });
    for (let i = 0; i < 3; i++) {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(body, shade), glowSprite("rgba(170,90,255,0.9)", 1.1));
      for (const s of [-1, 1]) {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.04), eye);
        e.position.set(s * 0.08, 0.03, 0.18);
        g.add(e);
      }
      g.visible = false;
      this.wisps.push({ g, phase: (i / 3) * Math.PI * 2, alive: false });
      scene.add(g);
    }
  }

  spawn(player: THREE.Vector3) {
    this.active = true;
    const x = THREE.MathUtils.clamp(player.x + (player.x > 0 ? -1 : 1) * (6 + Math.random() * 4), -34, 30);
    this.gate.position.set(x, 1.6, -3 + Math.random() * 6);
    this.gate.visible = true;
    this.wisps.forEach((w) => {
      w.alive = w.g.visible = true;
      w.g.position.copy(this.gate.position);
    });
  }

  pulse(at: THREE.Vector3) {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: "#6ffcee", transparent: true, side: THREE.DoubleSide, depthWrite: false }),
    );
    m.position.set(at.x, at.y + 0.9, at.z);
    this.scene.add(m);
    this.rings.push({ m, t: 0 });
    let hit = 0;
    for (const w of this.wisps) {
      if (w.alive && Math.hypot(w.g.position.x - at.x, w.g.position.z - at.z) < 4.2) {
        w.alive = w.g.visible = false;
        hit++;
      }
    }
    const closed = this.active && hit > 0 && this.wisps.every((w) => !w.alive);
    if (closed) {
      this.active = this.gate.visible = false;
      this.timer = 30 + Math.random() * 20;
    }
    return { hit, closed };
  }

  /** Returns true the first frame a rift opens. */
  update(dt: number, t: number, player: THREE.Vector3, paused: boolean) {
    this.rings = this.rings.filter((r) => {
      r.t += dt;
      r.m.scale.setScalar(0.3 + r.t * 9);
      (r.m.material as THREE.MeshBasicMaterial).opacity = 1 - r.t / 0.45;
      if (r.t < 0.45) return true;
      this.scene.remove(r.m);
      r.m.geometry.dispose();
      (r.m.material as THREE.Material).dispose();
      return false;
    });
    if (paused) return false;
    if (!this.active) {
      if ((this.timer -= dt) > 0) return false;
      this.spawn(player);
      return true;
    }
    this.gate.rotation.z = t;
    this.gate.rotation.y = Math.atan2(player.x - this.gate.position.x, player.z - this.gate.position.z);
    for (const w of this.wisps) {
      if (!w.alive) continue;
      const a = t * 1.3 + w.phase;
      const goal = new THREE.Vector3(this.gate.position.x, 1.2, this.gate.position.z);
      if (player.distanceTo(this.gate.position) < 8) goal.set(player.x, 1.2, player.z);
      goal.x += Math.cos(a) * 1.8;
      goal.z += Math.sin(a) * 1.8;
      goal.y += Math.sin(a * 2) * 0.3;
      w.g.position.lerp(goal, 1 - Math.exp(-dt * 1.4));
      w.g.lookAt(player.x, 1.2, player.z);
    }
    return false;
  }
}
