import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { type Layout, type Rig, glowSprite, radialTexture, rig, walkCycle } from "./assets";

const CROSS_X = -4;

export const FIREFLIES: { x: number; z: number; memory: string }[] = [
  { x: -36, z: -5.5, memory: "A first bicycle ride, from the subway steps to home." },
  { x: -21, z: 6.2, memory: "Somebody proposed under this tree and lost the ring in the petals." },
  { x: -0.5, z: -6.6, memory: "A street musician who only ever knew one song, and played it beautifully." },
  { x: 21, z: 5.8, memory: "Two strangers sharing one umbrella, too shy to speak." },
  { x: 33, z: -5.8, memory: "Someone waited here for the gate to open, and it was only dawn." },
];

const LINES = [
  "“Last train’s gone. Lovely night for it, though.”",
  "“Did you see the gate flicker? No? Just me, then.”",
  "“The noodle place is still open. Ren never closes.”",
  "“Your cat looked at me like I owe it money.”",
  "“Press the button before you cross. The taxis here are dreamers.”",
];

type Car = { o: THREE.Object3D; dir: 1 | -1; speed: number; v: number; honked: boolean };
type Walker = { r: Rig; dir: 1 | -1; z: number; speed: number; phase: number; pause: number };

export class Street {
  readonly group = new THREE.Group();
  signal: "go" | "wait" | "walk" = "go";
  private signalTime = 0;
  private cars: Car[] = [];
  private walkers: Walker[] = [];
  private rain: THREE.LineSegments;
  private rainSeed: Float32Array;
  private ripples: { m: THREE.Mesh; t: number }[] = [];
  private rippleNext = 0;
  private signalDots: THREE.Sprite[] = [];
  private fireflies: THREE.Sprite[] = [];
  private petals: THREE.Points;
  private lampLights: THREE.PointLight[] = [];
  private lampBoost: number[];
  private reflector: Reflector;
  private train: THREE.Object3D;
  private greatGate = new THREE.Group();
  private t = 0;
  raining = true;
  private dawn = 0;
  private sky = makeSky();
  private steam: THREE.Sprite[] = [];
  private moon: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;

  constructor(
    private layout: Layout,
    city: THREE.Object3D,
    actors: THREE.Object3D,
    private scene: THREE.Scene,
    private onHonk: () => void,
  ) {
    scene.background = new THREE.Color("#0a1030");
    scene.fog = new THREE.FogExp2("#2a2462", 0.0058);
    this.group.add(this.sky);
    this.group.add(city);

    this.hemi = new THREE.HemisphereLight("#8fa4ff", "#3a2448", 1.5);
    this.moon = new THREE.DirectionalLight("#b9c6ff", 1.6);
    this.moon.castShadow = true;
    this.moon.shadow.mapSize.set(1024, 1024);
    this.moon.shadow.bias = -0.0008;
    const c = this.moon.shadow.camera;
    c.left = c.bottom = -18;
    c.right = c.top = 18;
    c.far = 110;
    this.group.add(this.hemi, this.moon, this.moon.target);

    city.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        const distant = o.name.startsWith("city_far") || !!o.parent?.name.startsWith("city_far");
        o.castShadow = o.receiveShadow = !distant;
        if (o.name.startsWith("win_") || o.parent?.name.startsWith("win_")) o.material = (o.material as THREE.Material).clone();
      }
    });

    // Pools of light on wet pavement.
    const pool = (x: number, z: number, color: string, size: number) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(size, size),
        new THREE.MeshBasicMaterial({ map: radialTexture(color), blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.135, z);
      this.group.add(m);
    };
    layout.lamps.forEach(([x, z]) => pool(x, z, "rgba(255,190,110,0.33)", 5.5));
    layout.doors.forEach((d) => pool(d.x, d.z, "rgba(255,170,100,0.3)", 3.6));
    layout.interact.filter((i) => i.type === "vending").forEach((i) => pool(i.x, i.z, "rgba(120,200,255,0.3)", 3));

    for (let i = 0; i < 6; i++) {
      const l = new THREE.PointLight("#ffbf7a", 14, 11, 1.8);
      this.lampLights.push(l);
      this.group.add(l);
    }
    this.lampBoost = layout.lamps.map(() => 0);

    // Wet-road reflections, added on top of the Blender asphalt.
    this.reflector = new Reflector(new THREE.PlaneGeometry(96, 8), {
      textureWidth: 512,
      textureHeight: 512,
      shader: {
        name: "WetRoad",
        uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, strength: { value: 0.42 }, time: { value: 0 } },
        vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
          void main(){ vUv = textureMatrix * vec4(position,1.0); vW = (modelMatrix*vec4(position,1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform sampler2D tDiffuse; uniform float strength; uniform float time; varying vec4 vUv; varying vec3 vW;
          float n(vec2 p){ return sin(p.x*2.1+sin(p.y*3.3))*sin(p.y*2.7+sin(p.x*1.7)); }
          void main(){ vec2 d = vec2(n(vW.xz*4.0+time), n(vW.zx*5.0-time))*0.004;
          vec3 c = texture2DProj(tDiffuse, vec4(vUv.xy + d*vUv.w, vUv.zw)).rgb;
          float puddle = 0.35 + 0.65*smoothstep(-0.2,0.6,n(vW.xz*0.45));
          gl_FragColor = vec4(c*strength*puddle, 1.0); }`,
      },
    });
    this.reflector.rotation.x = -Math.PI / 2;
    this.reflector.position.y = 0.003;
    const rm = this.reflector.material as THREE.ShaderMaterial;
    rm.transparent = true;
    rm.blending = THREE.AdditiveBlending;
    rm.depthWrite = false;
    this.group.add(this.reflector);

    const get = (n: string) => actors.getObjectByName(n)!;
    (["car_a", "car_b", "car_c", "car_a"] as const).forEach((name, i) => {
      const dir = i % 2 ? -1 : 1;
      const o = get(name).clone();
      o.position.set(-45 + i * 24, 0, dir * 1.8);
      o.rotation.y = dir === 1 ? 0 : Math.PI;
      o.traverse((m) => (m.castShadow = true));
      for (const s of [-1, 1]) {
        const g = glowSprite("rgba(255,236,190,0.35)", 0.9);
        g.position.set(2.0, 0.66, s * 0.56);
        o.add(g);
      }
      this.cars.push({ o, dir, speed: 5 + Math.random() * 2, v: 5, honked: false });
      this.group.add(o);
    });

    this.train = get("train");
    this.train.position.set(-90, 6.5, -21);
    this.group.add(this.train);

    this.spawnWalkers(get("player"));

    this.rainSeed = new Float32Array(1400 * 3).map(() => Math.random());
    const rg = new THREE.BufferGeometry();
    rg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(1400 * 6), 3));
    this.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: "#9fb8ff", transparent: true, opacity: 0.28 }));
    this.rain.frustumCulled = false;
    this.group.add(this.rain);

    const ringGeo = new THREE.RingGeometry(0.85, 1, 24).rotateX(-Math.PI / 2);
    for (let i = 0; i < 40; i++) {
      const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: "#8fb0ff", transparent: true, opacity: 0, depthWrite: false }));
      this.ripples.push({ m, t: 1 });
      this.group.add(m);
    }

    const pp = new Float32Array(260 * 3).map((_, i) => (i % 3 === 0 ? -34 + Math.random() * 68 : i % 3 === 1 ? Math.random() * 4 : -7 + Math.random() * 14));
    const pg = new THREE.BufferGeometry();
    pg.setAttribute("position", new THREE.BufferAttribute(pp, 3));
    this.petals = new THREE.Points(pg, new THREE.PointsMaterial({ color: "#ffb4d2", size: 0.07 }));
    this.group.add(this.petals);

    layout.signals.forEach(([x, y, z]) => {
      const s = glowSprite("rgba(255,255,255,1)", 0.55);
      s.position.set(x, y, z);
      this.signalDots.push(s);
      this.group.add(s);
    });

    FIREFLIES.forEach((f) => {
      const s = glowSprite("rgba(160,255,230,1)", 0.7);
      s.position.set(f.x, 1.1, f.z);
      this.fireflies.push(s);
      this.group.add(s);
    });

    for (const x of [-30, -12, 9, 27])
      for (let k = 0; k < 6; k++) {
        const puff = glowSprite("rgba(150,160,215,0.5)", 1);
        puff.material.blending = THREE.NormalBlending;
        puff.userData = { x, k };
        this.steam.push(puff);
        this.group.add(puff);
      }

    const portal = new THREE.Mesh(
      new THREE.CircleGeometry(3, 48),
      new THREE.MeshBasicMaterial({ map: radialTexture("rgba(255,255,255,0.95)", "rgba(120,60,255,0.55)"), transparent: true, side: THREE.DoubleSide }),
    );
    portal.rotation.y = Math.PI / 2;
    this.greatGate.add(portal, glowSprite("rgba(150,90,255,0.8)", 11));
    this.greatGate.position.set(37, 3.7, 0);
    this.greatGate.visible = false;
    this.group.add(this.greatGate);

    scene.add(this.group);
  }

  private spawnWalkers(template: THREE.Object3D) {
    const coats = ["#8a3a55", "#2f6a68", "#8a7a3a", "#4a3f8a", "#7a4a2f"];
    coats.forEach((coat, i) => {
      const o = template.clone(true);
      const swapped = new Map<THREE.Material, THREE.Material>();
      o.traverse((m) => {
        if (!(m instanceof THREE.Mesh)) return;
        const src = m.material as THREE.MeshStandardMaterial;
        const { r, b } = src.color;
        if (b > r * 1.6 && b < 0.3) {
          if (!swapped.has(src)) swapped.set(src, Object.assign(src.clone(), { color: new THREE.Color(coat) }));
          m.material = swapped.get(src)!;
        }
        m.castShadow = true;
      });
      o.name = "player"; // keep limb names resolvable
      const r = rig(o);
      if (i % 2 === 0) {
        const umbrella = new THREE.Mesh(
          new THREE.ConeGeometry(0.85, 0.35, 10, 1, true),
          new THREE.MeshStandardMaterial({ color: coat, side: THREE.DoubleSide, roughness: 0.4 }),
        );
        umbrella.position.set(0.15, 2.2, 0.1);
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.1), new THREE.MeshStandardMaterial({ color: "#222" }));
        stick.position.set(0.25, 1.65, 0.15);
        o.add(umbrella, stick);
      }
      const dir = i % 2 ? -1 : 1;
      const z = i % 2 ? 5.1 : -5.2;
      o.position.set(-20 + i * 12, 0.12, z);
      o.scale.setScalar(0.96);
      this.walkers.push({ r, dir, z, speed: 0.9 + Math.random() * 0.5, phase: Math.random() * 6, pause: 0 });
      this.group.add(o);
    });
  }

  walkerNear(p: THREE.Vector3) {
    return this.walkers.find((w) => w.r.root.position.distanceTo(p) < 1.4);
  }

  greet(w: Walker, p: THREE.Vector3) {
    w.pause = 3;
    w.r.root.rotation.y = Math.atan2(p.x - w.r.root.position.x, p.z - w.r.root.position.z);
    return LINES[Math.floor(Math.random() * LINES.length)];
  }

  pressSignal() {
    if (this.signal !== "go") return false;
    this.signal = "wait";
    this.signalTime = 2;
    return true;
  }

  boostLamp(p: THREE.Vector3) {
    this.layout.lamps.forEach(([x, z], i) => {
      if (Math.hypot(p.x - x, p.z - z) < 4.5) this.lampBoost[i] = 12;
    });
  }

  ripple(x: number, z: number) {
    const r = this.ripples[this.rippleNext++ % this.ripples.length];
    r.t = 0;
    r.m.position.set(x, Math.abs(z) > 4 ? 0.14 : 0.02, z);
  }

  /** Returns the index of a memory firefly the player has just touched. */
  collect(p: THREE.Vector3, taken: number[], reveal: boolean) {
    let hit = -1;
    this.fireflies.forEach((s, i) => {
      s.visible = reveal && !taken.includes(i);
      if (s.visible && Math.hypot(p.x - s.position.x, p.z - s.position.z) < 0.9) hit = i;
    });
    return hit;
  }

  setWindows(state: (building: number, floor: number) => "locked" | "open" | "done") {
    for (let b = 0; b < 4; b++)
      for (let f = 1; f < 3; f++) {
        const s = state(b, f);
        this.group.getObjectByName(`win_${b}_${f}`)?.traverse((o) => {
          if (!(o instanceof THREE.Mesh)) return;
          const m = o.material as THREE.MeshStandardMaterial;
          m.userData.base ??= m.emissiveIntensity;
          m.emissiveIntensity = m.userData.base * (s === "locked" ? 0.18 : s === "open" ? 0.6 : 1.5);
        });
      }
  }

  openGreatGate(open: boolean) {
    this.greatGate.visible = open;
  }

  set reflections(on: boolean) {
    this.reflector.visible = on;
  }

  update(dt: number, player: THREE.Vector3, camera: THREE.Camera, finale: boolean) {
    this.t += dt;
    const t = this.t;

    if (this.signal !== "go" && (this.signalTime -= dt) <= 0) {
      this.signal = this.signal === "wait" ? "walk" : "go";
      this.signalTime = 9;
    }
    this.signalDots.forEach((s) =>
      s.material.color.set(this.signal === "walk" ? "#4dff9a" : this.signal === "wait" ? "#ffd34f" : "#ff4a4a"),
    );

    for (const car of this.cars) {
      const x = car.o.position.x;
      let target = car.speed;
      // distance ahead to anything that must be given way to
      const ahead = (obstacle: number) => (obstacle - x) * car.dir;
      if (this.signal === "walk") {
        const d = ahead(CROSS_X - car.dir * 2.2);
        if (d > 0 && d < 9) target = Math.min(target, Math.max(0, (d - 2.2) * 1.2));
      }
      if (Math.abs(player.z - car.o.position.z) < 1.5) {
        const d = ahead(player.x);
        if (d > 0 && d < 7) {
          target = Math.min(target, Math.max(0, (d - 3) * 1.5));
          if (!car.honked && d < 5) {
            car.honked = true;
            this.onHonk();
          }
        } else car.honked = false;
      }
      for (const other of this.cars) {
        if (other === car || other.dir !== car.dir) continue;
        const d = ahead(other.o.position.x);
        if (d > 0 && d < 8) target = Math.min(target, Math.max(0, (d - 5) * 1.5));
      }
      car.v = THREE.MathUtils.damp(car.v, target, target < car.v ? 6 : 1.5, dt);
      car.o.position.x += car.dir * car.v * dt;
      if (car.o.position.x * car.dir > 74) car.o.position.x = -74 * car.dir;
    }

    for (const w of this.walkers) {
      const o = w.r.root;
      w.pause = Math.max(0, w.pause - dt);
      const blocked = Math.hypot(player.x - o.position.x - w.dir * 0.7, player.z - o.position.z) < 0.8;
      const moving = !w.pause && !blocked;
      if (moving) {
        o.position.x += w.dir * w.speed * dt;
        if (o.position.x > 33) w.dir = -1;
        if (o.position.x < -38) w.dir = 1;
        o.rotation.y = w.dir * (Math.PI / 2);
        w.phase += dt * w.speed * 5;
      }
      walkCycle(w.r, w.phase, moving ? 0.7 : 0);
    }

    this.train.position.x = ((t * 14) % 420) - 140;

    const pos = this.rain.geometry.attributes.position as THREE.BufferAttribute;
    this.rain.visible = this.raining && !finale;
    if (this.rain.visible) {
      const a = pos.array as Float32Array;
      for (let i = 0; i < 1400; i++) {
        const sx = this.rainSeed[i * 3], sy = this.rainSeed[i * 3 + 1], sz = this.rainSeed[i * 3 + 2];
        const x = camera.position.x + (sx - 0.5) * 34;
        const y = 14 - ((sy * 14 + t * (13 + sz * 5)) % 14);
        const z = camera.position.z + (sz - 0.5) * 34;
        a.set([x, y, z, x + 0.03, y + 0.45, z], i * 6);
      }
      pos.needsUpdate = true;
      if (Math.random() < dt * 30) this.ripple(player.x + (Math.random() - 0.5) * 16, -3.8 + Math.random() * 7.6);
    }
    for (const r of this.ripples) {
      r.t += dt * 1.8;
      (r.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - r.t) * 0.5;
      r.m.scale.setScalar(0.05 + r.t * 0.45);
    }

    const pp = this.petals.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pp.count; i++) {
      let y = pp.getY(i) - dt * 0.35;
      if (y < 0.13) y = 4.2;
      pp.setXYZ(i, pp.getX(i) + Math.sin(t + i) * dt * 0.3 + dt * 0.15, y, pp.getZ(i) + Math.cos(t * 0.7 + i) * dt * 0.2);
      if (pp.getX(i) > 34) pp.setX(i, -34);
    }
    pp.needsUpdate = true;

    for (const puff of this.steam) {
      const age = (t * 0.22 + puff.userData.k / 6) % 1;
      puff.position.set(puff.userData.x + Math.sin(age * 5 + puff.userData.k) * 0.2, 0.1 + age * 2.6, 1.6);
      puff.scale.setScalar(0.5 + age * 1.7);
      puff.material.opacity = (1 - age) * 0.4;
    }
    this.sky.position.copy(camera.position);
    (this.sky.material as THREE.ShaderMaterial).uniforms.dawn.value = this.dawn;
    (this.sky.material as THREE.ShaderMaterial).uniforms.time.value = t;

    this.fireflies.forEach((s, i) => (s.position.y = 1.1 + Math.sin(t * 2 + i) * 0.18));
    this.greatGate.children[0].rotation.z = t * 0.6;

    // Only the lamps nearest the player get a real light.
    const near = this.layout.lamps
      .map(([x, z], i) => ({ x, z, i, d: Math.hypot(x - player.x, z - player.z) }))
      .sort((a, b) => a.d - b.d);
    this.lampBoost = this.lampBoost.map((v) => Math.max(0, v - dt));
    this.lampLights.forEach((l, k) => {
      const n = near[k];
      l.position.set(n.x, 3.8, n.z);
      l.intensity = this.lampBoost[n.i] ? 45 : 11;
    });

    this.moon.position.set(player.x - 14, 46, player.z + 5);
    this.moon.target.position.set(player.x, 0, player.z);

    this.dawn = THREE.MathUtils.damp(this.dawn, finale ? 1 : 0, 0.4, dt);
    if (this.dawn > 0.001) {
      (this.scene.background as THREE.Color).set("#0a1030").lerp(new THREE.Color("#f2a98a"), this.dawn);
      this.scene.fog!.color.set("#2a2462").lerp(new THREE.Color("#f0b4a0"), this.dawn);
      this.moon.color.set("#b9c6ff").lerp(new THREE.Color("#ffd2a0"), this.dawn);
      this.moon.intensity = 1.6 + this.dawn * 2;
      this.hemi.intensity = 1.5 + this.dawn * 1.2;
    } else {
      (this.scene.background as THREE.Color).set("#0a1030");
      this.scene.fog!.color.set("#2a2462");
      this.moon.color.set("#b9c6ff");
      this.moon.intensity = 1.6;
      this.hemi.intensity = 1.5;
    }
  }
}

/** Painted anime night: gradient, drifting clouds and stars, warming to dawn at the finale. */
function makeSky() {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(200, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { dawn: { value: 0 }, time: { value: 0 } },
      vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform float dawn; uniform float time; varying vec3 vDir;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
        float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
        float fbm(vec2 p){ float v = 0.0, a = 0.5; for(int i=0;i<5;i++){ v += a*noise(p); p *= 2.03; a *= 0.5; } return v; }
        void main(){
          vec3 d = normalize(vDir); float h = max(d.y, 0.0);
          vec3 night = mix(vec3(0.16,0.07,0.26), vec3(0.008,0.02,0.10), smoothstep(0.0,0.6,h));
          night += vec3(0.22,0.06,0.16) * pow(1.0-h, 7.0);
          vec3 morn = mix(vec3(1.0,0.45,0.28), vec3(0.18,0.34,0.70), smoothstep(0.0,0.55,h));
          vec3 col = mix(night, morn, dawn);
          vec2 uv = d.xz / (h + 0.18);
          float c = smoothstep(0.48, 0.78, fbm(uv*1.6 + vec2(time*0.006, 0.0)));
          col = mix(col, mix(vec3(0.09,0.08,0.27), vec3(1.0,0.66,0.55), dawn), c*0.75);
          vec2 g = floor(vec2(atan(d.z,d.x)*180.0, d.y*260.0));
          float star = step(0.9965, hash(g)) * smoothstep(0.08,0.4,h) * (1.0-c) * (1.0-dawn);
          col += star * (0.6 + 0.4*sin(time*2.0 + hash(g)*40.0));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  return sky;
}
