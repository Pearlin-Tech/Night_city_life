import * as THREE from "three";
import { glowSprite } from "./assets";

export type CatMode = "follow" | "stay" | "lead" | "ride";

/** Miso: follows, sits, grooms, leads the way, and rides on your shoulder once you are friends. */
export class Cat {
  mode: CatMode = "follow";
  target: THREE.Vector3 | null = null;
  private legs: THREE.Object3D[];
  private tail: THREE.Object3D[];
  private head: THREE.Object3D;
  private body: THREE.Object3D;
  private hearts: { s: THREE.Sprite; t: number }[] = [];
  private t = 0;
  private gait = 0;
  private idle = 0;
  private reaction = 0;

  constructor(readonly root: THREE.Object3D) {
    this.legs = [0, 1, 2, 3].map((i) => root.getObjectByName(`cat_leg${i}`)!);
    this.tail = [0, 1, 2, 3, 4].map((i) => root.getObjectByName(`cat_tail${i}`)!);
    this.head = root.getObjectByName("cat_head")!;
    this.body = root.getObjectByName("cat_body")!;
  }

  love() {
    this.reaction = 2.4;
    for (let i = 0; i < 5; i++) {
      const s = glowSprite("rgba(255,120,170,1)", 0.18);
      s.position.copy(this.root.position).add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 0.6, (Math.random() - 0.5) * 0.5));
      this.root.parent?.add(s);
      this.hearts.push({ s, t: -i * 0.18 });
    }
  }

  warpBeside(p: THREE.Vector3) {
    this.root.position.set(p.x - 1, p.y, p.z + 0.6);
  }

  update(dt: number, player: THREE.Object3D, camera: THREE.Camera) {
    this.t += dt;
    this.reaction = Math.max(0, this.reaction - dt);
    const pos = this.root.position;
    let speed = 0;

    if (this.mode === "ride") {
      const side = new THREE.Vector3(0.32, 1.32, -0.05).applyAxisAngle(THREE.Object3D.DEFAULT_UP, player.rotation.y);
      pos.copy(player.position).add(side);
      this.root.rotation.y = player.rotation.y;
    } else {
      let goal: THREE.Vector3 | null = null;
      let stopAt = 1.3;
      if (this.mode === "follow") goal = player.position;
      if (this.mode === "lead" && this.target) {
        stopAt = 0.4;
        // Wait for the walker instead of running off.
        goal = pos.distanceTo(player.position) < 5 ? this.target : null;
        if (pos.distanceTo(this.target) < 0.5 && player.position.distanceTo(this.target) < 2.5) this.mode = "follow";
      }
      if (goal) {
        const to = new THREE.Vector3().subVectors(goal, pos).setY(0);
        const d = to.length();
        if (d > 16 && this.mode === "follow") this.warpBeside(player.position);
        else if (d > stopAt) {
          speed = Math.min(8, this.mode === "lead" ? 3.2 : d * 1.8);
          pos.addScaledVector(to.normalize(), speed * dt);
          turn(this.root, Math.atan2(to.x, to.z), dt * 9);
        }
      }
      pos.y = player.position.y > 0.5 ? 0 : THREE.MathUtils.damp(pos.y, Math.abs(pos.z) > 4 && Math.abs(pos.z) < 7.5 ? 0.12 : 0, 10, dt);
    }

    this.gait += dt * speed * 4.5;
    this.idle = speed > 0.1 ? 0 : this.idle + dt;
    const sitting = this.mode === "ride" || this.idle > 2.5;
    const sit = sitting ? 1 : 0;

    this.body.rotation.x = THREE.MathUtils.damp(this.body.rotation.x, -0.5 * sit, 6, dt);
    this.body.position.y = 0.3 - 0.05 * sit + Math.sin(this.t * 2.4) * 0.006 + (speed > 0.1 ? Math.abs(Math.sin(this.gait)) * 0.025 : 0);
    this.legs.forEach((leg, i) => {
      const walk = speed > 0.1 ? Math.sin(this.gait + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.6 : 0;
      const tuck = i > 1 ? -1.3 * sit : 0;
      leg.rotation.x = THREE.MathUtils.damp(leg.rotation.x, walk + tuck, 14, dt);
    });
    this.tail.forEach((seg, i) => {
      seg.rotation.y = Math.sin(this.t * (this.reaction ? 7 : 2.2) - i * 0.6) * 0.22;
      seg.rotation.x = i === 0 ? (this.reaction || speed > 0.1 ? 1.0 : 0.25) : 0.16;
    });

    // Look up at whoever is paying attention; nuzzle while being petted.
    const look = this.reaction ? camera.position : player.position;
    const local = this.root.worldToLocal(look.clone().setY(look.y + (this.reaction ? 0 : 1.4)));
    const yaw = THREE.MathUtils.clamp(Math.atan2(local.x, local.z), -1.1, 1.1);
    this.head.rotation.y = THREE.MathUtils.damp(this.head.rotation.y, speed > 0.1 ? 0 : yaw, 5, dt);
    this.head.rotation.x = THREE.MathUtils.damp(this.head.rotation.x, sit ? 0.3 : 0, 5, dt);
    this.head.rotation.z = this.reaction ? Math.sin(this.t * 5) * 0.3 : 0;

    this.hearts = this.hearts.filter((h) => {
      h.t += dt;
      h.s.visible = h.t > 0;
      if (h.t > 0) h.s.position.y += dt * 0.7;
      h.s.material.opacity = 1 - h.t / 1.4;
      if (h.t < 1.4) return true;
      h.s.removeFromParent();
      h.s.material.map?.dispose();
      h.s.material.dispose();
      return false;
    });
  }
}

export function turn(o: THREE.Object3D, to: number, k: number) {
  const diff = Math.atan2(Math.sin(to - o.rotation.y), Math.cos(to - o.rotation.y));
  o.rotation.y += diff * Math.min(1, k);
}
