import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { type Box, type Layout, type Rig, glowSprite, loadAssets, rig, walkCycle } from "./assets";
import { Sound } from "./audio";
import { Cat, turn } from "./cat";
import { type Progress, freshProgress, levelOf, loadProgress, rankOf, saveProgress, sealCount } from "./progress";
import { Rifts } from "./rifts";
import { BUILDING_NAMES, FLOOR_LOCK, STORIES } from "./stories";
import { FIREFLIES, Street } from "./street";

export type Panel =
  | { type: "elevator"; building: number }
  | { type: "clue"; story: number; clue: number }
  | { type: "talk"; story: number; choice: number | null }
  | { type: "cat" }
  | { type: "vending" }
  | { type: "taxi" }
  | { type: "journal" }
  | { type: "album" }
  | { type: "help" }
  | { type: "finale" };

export type View = {
  ready: boolean;
  load: number;
  error: string | null;
  started: boolean;
  room: number | null;
  prompt: string | null;
  panel: Panel | null;
  toast: { id: number; text: string } | null;
  banner: { id: number; title: string; sub: string } | null;
  lens: boolean;
  filter: number;
  objective: string;
  progress: Progress;
  sound: boolean;
  rain: boolean;
  quality: "high" | "low";
  flash: number;
};

export const FILTERS = [
  { name: "Natural", css: "none" },
  { name: "Cinema", css: "contrast(1.18) saturate(1.25) sepia(0.12)" },
  { name: "Noir", css: "grayscale(1) contrast(1.3) brightness(1.08)" },
  { name: "Dream", css: "saturate(1.6) brightness(1.12) hue-rotate(-12deg)" },
];

type Spot = { x: number; z: number; r: number; label: string; run: () => void; penalty?: number };

export class Game {
  private renderer: THREE.WebGLRenderer;
  private composer!: EffectComposer;
  private renderPass!: RenderPass;
  private bloom!: UnrealBloomPass;
  private camera = new THREE.PerspectiveCamera(55, 1, 0.1, 420);
  private cityScene = new THREE.Scene();
  private roomScene = new THREE.Scene();
  private timer = new THREE.Timer();
  private sound = new Sound();
  private layout!: Layout;
  private street!: Street;
  private rifts!: Rifts;
  private cat!: Cat;
  private player!: Rig;
  private rooms: THREE.Object3D[] = [];
  private echo: THREE.Object3D[][] = [];
  private marks: THREE.Sprite[] = [];
  private npcs: Rig[] = [];
  private gallery: THREE.Mesh[] = [];
  private keys = new Set<string>();
  private stick = { x: 0, y: 0 };
  private yaw = -Math.PI / 2;
  private pitch = 0.16;
  private dist = 6.5;
  private roomYaw = 0;
  private fov = 55;
  private velY = 0;
  private lift = 0;
  private phase = 0;
  private boost = 0;
  private cooldown = 0;
  private bench = 0;
  private spot: Spot | null = null;
  private drag: { id: number; x: number; y: number; moved: number } | null = null;
  private disposed = false;
  private frames = 0;
  private slowFrames = 0;
  private toastId = 0;
  private cleanup: (() => void)[] = [];
  view: View = {
    ready: false, load: 0, error: null, started: false, room: null, prompt: null, panel: null, toast: null,
    banner: null, lens: false, filter: 0, objective: "", progress: freshProgress(), sound: false, rain: true,
    quality: "high", flash: 0,
  };

  constructor(private canvas: HTMLCanvasElement, private photos: string[], private onView: (v: View) => void) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.view.progress = loadProgress();
    this.view.quality = window.matchMedia("(pointer: coarse)").matches ? "low" : "high";
  }

  async init() {
    const assets = await loadAssets((load) => this.emit({ load }));
    if (this.disposed) return;
    this.layout = assets.layout;
    const actors = assets.actors;

    this.street = new Street(this.layout, assets.city, actors, this.cityScene, () => this.sound.honk());
    this.rifts = new Rifts(this.cityScene);

    const p = actors.getObjectByName("player")!;
    this.player = rig(p);
    p.traverse((m) => (m.castShadow = true));
    p.position.set(-30, 0.12, -5.2);
    p.rotation.y = Math.PI / 2;
    this.cityScene.add(p);
    const catRoot = actors.getObjectByName("cat")!;
    catRoot.scale.setScalar(1.05);
    catRoot.traverse((m) => (m.castShadow = true));
    this.cat = new Cat(catRoot);
    this.cat.warpBeside(p.position);
    this.cityScene.add(catRoot);

    this.buildRooms(assets.interiors);

    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.cityScene, this.camera);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.38, 0.4, 0.9);
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.bindInput();
    this.applyQuality();
    this.refreshWorld();
    this.emit({ ready: true, load: 100 });
    this.renderer.setAnimationLoop((t) => this.frame(t));
    if (process.env.NODE_ENV !== "production") (window as unknown as { __ncl?: Game }).__ncl = this;
  }

  private buildRooms(interiors: THREE.Object3D) {
    const hemi = new THREE.HemisphereLight("#b7b4ff", "#4a2c34", 1.7);
    const key = new THREE.DirectionalLight("#ffd8b0", 1.2);
    key.position.set(3, 8, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0008;
    this.roomScene.add(hemi, key);
    for (const [x, y, z, c, i] of [[-3.5, 2.8, -2.4, "#ffb06a", 14], [3.5, 2.6, -1, "#ff9ec4", 9], [0, 2.4, -3.4, "#7aa6ff", 12]] as const) {
      const l = new THREE.PointLight(c, i, 9, 1.6);
      l.position.set(x, y, z);
      this.roomScene.add(l);
    }
    this.roomScene.background = new THREE.Color("#090a1c");

    STORIES.forEach((_, i) => {
      const room = interiors.getObjectByName(`room_${i}`)!;
      room.visible = false;
      room.traverse((m) => {
        if (m instanceof THREE.Mesh) m.castShadow = m.receiveShadow = true;
      });
      this.rooms[i] = room;
      const npc = room.getObjectByName(`npc_${i}`)!;
      this.npcs[i] = rig(npc);
      this.echo[i] = [];
      const echoClue = room.getObjectByName(`clue_${i}_2`)!;
      echoClue.traverse((m) => {
        if (!(m instanceof THREE.Mesh)) return;
        m.material = Object.assign((m.material as THREE.MeshStandardMaterial).clone(), {
          transparent: true, opacity: 0.72, emissive: new THREE.Color("#46e6d8"), emissiveIntensity: 0.7,
        });
      });
      this.echo[i].push(echoClue);
      this.roomScene.add(room);
    });
    for (let k = 0; k < 4; k++) {
      const s = glowSprite("rgba(255,224,130,1)", 0.55);
      this.marks.push(s);
      this.roomScene.add(s);
    }
    this.buildGallery();
  }

  /** Eight frames in the darkroom: the maker's photographs first, then the visitor's. */
  private buildGallery() {
    const slots: [number, number, number, number][] = [
      [-3.9, 2, -4.12, 0], [3.9, 2, -4.12, 0],
      [-5.12, 2, -2.2, Math.PI / 2], [-5.12, 2, -0.2, Math.PI / 2], [-5.12, 2, 1.8, Math.PI / 2],
      [5.12, 2, -2.2, -Math.PI / 2], [5.12, 2, -0.2, -Math.PI / 2], [5.12, 2, 1.8, -Math.PI / 2],
    ];
    for (const [x, y, z, ry] of slots) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.2), new THREE.MeshBasicMaterial({ color: "#cfcfd8" }));
      m.position.set(x, y, z);
      m.rotation.y = ry;
      this.rooms[9].add(m);
      this.gallery.push(m);
    }
    this.hangPhotos();
  }

  private hangPhotos() {
    const sources = [...this.photos, ...this.view.progress.shots.map((s) => s.data)];
    this.gallery.forEach((frame, i) => {
      const mat = frame.material as THREE.MeshBasicMaterial;
      const use = (t: THREE.Texture) => {
        mat.map?.dispose();
        t.colorSpace = THREE.SRGBColorSpace;
        mat.map = t;
        mat.needsUpdate = true;
      };
      if (sources[i]) new THREE.TextureLoader().load(sources[i], use);
      else {
        const c = document.createElement("canvas");
        c.width = 320;
        c.height = 256;
        const g = c.getContext("2d")!;
        g.fillStyle = "#15161f";
        g.fillRect(0, 0, 320, 256);
        g.fillStyle = "#8d90a8";
        g.textAlign = "center";
        g.font = "20px sans-serif";
        g.fillText("Undeveloped", 160, 118);
        g.font = "15px sans-serif";
        g.fillText("Press C to take a photo", 160, 148);
        use(new THREE.CanvasTexture(c));
      }
    });
  }

  private emit(patch: Partial<View> = {}) {
    this.view = { ...this.view, ...patch };
    this.onView(this.view);
  }

  private toast(text: string) {
    this.emit({ toast: { id: ++this.toastId, text } });
  }

  private banner(title: string, sub: string) {
    this.emit({ banner: { id: ++this.toastId, title, sub } });
  }

  // ------------------------------------------------------------ public actions
  start(withSound: boolean) {
    this.sound.setEnabled(withSound);
    this.emit({ started: true, sound: withSound });
    this.banner("YOU HAVE AWAKENED", "Rank E · Twelve lit windows are waiting");
    this.canvas.focus();
  }

  toggleSound() {
    this.sound.setEnabled(!this.view.sound);
    this.emit({ sound: !this.view.sound });
  }

  toggleRain() {
    this.street.raining = !this.view.rain;
    this.sound.setRain(this.view.rain ? 0 : 1);
    this.emit({ rain: !this.view.rain });
  }

  toggleQuality() {
    this.emit({ quality: this.view.quality === "high" ? "low" : "high" });
    this.applyQuality();
  }

  private applyQuality() {
    const high = this.view.quality === "high";
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, high ? 1.6 : 1));
    this.bloom.enabled = true;
    this.street.reflections = high;
    this.resize();
  }

  open(panel: Panel | null) {
    this.keys.clear();
    this.stick.x = this.stick.y = 0;
    this.emit({ panel, lens: panel ? false : this.view.lens });
    if (!panel) this.canvas.focus();
  }

  close() {
    this.open(null);
  }

  enterRoom(story: number) {
    const b = Math.floor(story / 3);
    if (sealCount(this.view.progress) < FLOOR_LOCK[story % 3]) return;
    this.rooms.forEach((r, i) => (r.visible = i === story));
    this.spot = null;
    const p = this.player.root;
    this.roomScene.add(p, this.cat.root);
    p.position.set(0.6, 0, 3.2);
    p.rotation.y = Math.PI;
    if (this.cat.mode !== "ride") this.cat.mode = "follow";
    this.cat.warpBeside(p.position);
    this.roomYaw = 0;
    this.renderPass.scene = this.roomScene;
    this.bloom.strength = 0.25;
    this.emit({ room: story, panel: null, lens: false });
    this.banner(STORIES[story].title.toUpperCase(), `${BUILDING_NAMES[b]} · ${STORIES[story].floorLabel}`);
    this.toast(STORIES[story].hook);
    this.sound.chime();
    this.canvas.focus();
  }

  leaveRoom() {
    const story = this.view.room;
    if (story === null) return;
    const door = this.layout.doors[Math.floor(story / 3)];
    this.placeOnStreet(door.x, door.z);
    this.emit({ room: null, panel: null, lens: false });
  }

  private placeOnStreet(x: number, z: number) {
    this.spot = null;
    const p = this.player.root;
    this.cityScene.add(p, this.cat.root);
    p.position.set(x, 0.12, z);
    this.cat.warpBeside(p.position);
    this.renderPass.scene = this.cityScene;
    this.bloom.strength = 0.38;
  }

  travel(building: number) {
    const door = this.layout.doors[building];
    this.placeOnStreet(door.x, door.z);
    this.yaw = door.z < 0 ? 0 : Math.PI;
    this.open(null);
    this.toast(`The night taxi drops you at ${BUILDING_NAMES[building]}.`);
  }

  answer(story: number, choice: number) {
    const progress = this.view.progress;
    const state = progress.stories[story];
    const best = !!STORIES[story].choices[choice].best;
    const before = rankOf(progress).letter;
    const first = !state.done;
    const upgraded = !state.best && best;
    state.done = true;
    state.best ||= best;
    state.choice = choice;
    if (first) {
      progress.xp += best ? 120 : 70;
      progress.shards += best ? 3 : 1;
    } else if (upgraded) progress.xp += 50;
    this.commit();
    this.emit({ panel: { type: "talk", story, choice } });
    const after = rankOf(progress);
    if (first) this.sound.chime();
    if (after.letter !== before) {
      this.sound.rankUp();
      this.banner(`RANK UP — ${after.letter}`, after.title);
    } else if (first) this.banner("SEAL ACQUIRED", `${sealCount(progress)} of ${STORIES.length}`);
  }

  catAction(action: "pet" | "treat" | "lead" | "stay" | "follow" | "ride") {
    const p = this.view.progress;
    if (action === "pet") {
      this.cat.love();
      this.sound.purr();
      if (p.trust < 3) p.trust++;
      this.toast("Miso leans into your hand and purrs.");
    } else if (action === "treat") {
      if (p.shards < 1) return this.toast("No shards. Close a rift or finish a story first.");
      p.shards--;
      p.trust += 2;
      this.cat.love();
      this.sound.meow();
      this.toast("A fish biscuit vanishes instantly.");
    } else if (action === "lead") {
      const next = this.nextStory();
      if (next === null) this.toast("Miso looks east, toward the Great Gate.");
      if (this.view.room !== null) {
        this.toast("Miso paws at the door. Step outside first.");
      } else {
        const door = next === null ? { x: 35, z: 0 } : this.layout.doors[Math.floor(next / 3)];
        this.cat.target = new THREE.Vector3(door.x, 0.1, door.z);
        this.cat.mode = "lead";
        if (next !== null) this.toast(`Miso trots toward ${BUILDING_NAMES[Math.floor(next / 3)]}. Follow the tail.`);
      }
      this.sound.meow();
    } else if (action === "ride") {
      this.cat.mode = "ride";
      this.sound.purr();
    } else {
      this.cat.mode = action;
      this.sound.meow();
    }
    this.commit();
    this.open(null);
  }

  drink() {
    const p = this.view.progress;
    if (p.shards < 1) return this.toast("The machine only takes shards.");
    p.shards--;
    this.boost = 30;
    this.sound.chime();
    this.commit();
    this.open(null);
    this.toast("Moonlight Soda: you feel light on your feet for 30 seconds.");
  }

  restart() {
    Object.assign(this.view.progress, freshProgress(), { shots: this.view.progress.shots });
    this.cat.mode = "follow";
    this.leaveRoom();
    this.placeOnStreet(-30, -5.2);
    this.commit();
    this.open(null);
  }

  deleteShot(id: number) {
    const p = this.view.progress;
    p.shots = p.shots.filter((s) => s.id !== id);
    this.commit();
    this.hangPhotos();
  }

  toggleLens() {
    if (this.view.panel || !this.view.started) return;
    this.fov = 55;
    this.emit({ lens: !this.view.lens });
    this.sound.blip();
  }

  cycleFilter() {
    this.emit({ filter: (this.view.filter + 1) % FILTERS.length });
  }

  capture() {
    if (!this.view.lens) return;
    this.composer.render();
    const out = document.createElement("canvas");
    out.width = 640;
    out.height = Math.round((640 * this.canvas.height) / this.canvas.width);
    const g = out.getContext("2d")!;
    g.filter = FILTERS[this.view.filter].css;
    g.drawImage(this.canvas, 0, 0, out.width, out.height);
    const p = this.view.progress;
    const where = this.view.room === null ? "Lantern Boulevard" : STORIES[this.view.room].title;
    p.shots = [{ id: Date.now(), data: out.toDataURL("image/jpeg", 0.78), where }, ...p.shots].slice(0, 12);
    this.commit();
    this.hangPhotos();
    this.sound.shutter();
    this.emit({ flash: this.view.flash + 1 });
    this.toast("Developed. Find it in your Album, and on the darkroom walls.");
  }

  pulse() {
    if (this.view.panel || this.view.room !== null || this.cooldown > 0 || !this.view.started) return;
    this.cooldown = 0.7;
    const at = this.player.root.position;
    this.sound.pulse();
    this.street.boostLamp(at);
    const { hit, closed } = this.rifts.pulse(at);
    if (!hit) return;
    const p = this.view.progress;
    p.xp += hit * 10;
    if (closed) {
      p.xp += 40;
      p.shards += 2;
      this.sound.chime();
      this.banner("RIFT CLOSED", "+40 XP · +2 shards");
    }
    this.commit();
  }

  jump() {
    if (this.view.lens) return this.capture();
    if (this.lift === 0 && !this.view.panel) this.velY = 4.6;
  }

  interact() {
    if (!this.view.panel && this.view.started) this.spot?.run();
  }

  setStick(x: number, y: number) {
    this.stick = { x, y };
  }

  private commit() {
    saveProgress(this.view.progress);
    this.refreshWorld();
    this.emit({ progress: { ...this.view.progress } });
  }

  private refreshWorld() {
    const p = this.view.progress;
    const seals = sealCount(p);
    this.street.setWindows((b, f) => (p.stories[b * 3 + f].done ? "done" : seals < FLOOR_LOCK[f] ? "locked" : "open"));
    this.street.openGreatGate(seals === STORIES.length);
    const next = this.nextStory();
    this.view.objective =
      seals === STORIES.length
        ? p.finale ? "Dawn has come. Wander, photograph, revisit." : "Walk into the Great Gate at the east end."
        : next === null ? "" : `Visit ${BUILDING_NAMES[Math.floor(next / 3)]}, ${STORIES[next].floorLabel}`;
  }

  private nextStory() {
    const p = this.view.progress;
    const seals = sealCount(p);
    for (let f = 0; f < 3; f++)
      for (let b = 0; b < 4; b++) if (!p.stories[b * 3 + f].done && seals >= FLOOR_LOCK[f]) return b * 3 + f;
    return null;
  }

  // ------------------------------------------------------------ input
  private bindInput() {
    const on = <K extends keyof WindowEventMap>(k: K, fn: (e: WindowEventMap[K]) => void, t: Window | HTMLElement = window) => {
      t.addEventListener(k, fn as EventListener, { passive: false });
      this.cleanup.push(() => t.removeEventListener(k, fn as EventListener));
    };
    on("resize", () => this.resize());
    on("blur", () => this.keys.clear());
    on("keyup", (e) => this.keys.delete(e.code));
    on("keydown", (e) => {
      if (!this.view.started) return;
      if (e.code === "Escape") {
        if (this.view.panel) this.close();
        else if (this.view.lens) this.toggleLens();
        else if (this.view.room !== null) this.leaveRoom();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // Let focused buttons keep Space and Enter.
      if ((e.target as HTMLElement).closest?.("button, a") && (e.code === "Space" || e.code === "Enter")) return;
      if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
      if (e.repeat) return;
      const panelKeys: Record<string, Panel> = { KeyQ: { type: "journal" }, KeyB: { type: "album" }, KeyH: { type: "help" } };
      if (panelKeys[e.code]) return this.open(this.view.panel?.type === panelKeys[e.code].type ? null : panelKeys[e.code]);
      if (this.view.panel) return;
      this.keys.add(e.code);
      if (e.code === "KeyE") this.interact();
      if (e.code === "KeyF") this.pulse();
      if (e.code === "KeyC") this.toggleLens();
      if (e.code === "KeyV" && this.view.lens) this.cycleFilter();
      if (e.code === "KeyG" && this.view.room === 9) this.open({ type: "album" });
      if (e.code === "Space") this.jump();
    });
    on("pointerdown", (e) => {
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
      this.canvas.setPointerCapture(e.pointerId);
      this.canvas.focus();
    }, this.canvas);
    on("pointermove", (e) => {
      const d = this.drag;
      if (!d || d.id !== e.pointerId || this.view.panel) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      d.x = e.clientX;
      d.y = e.clientY;
      d.moved += Math.abs(dx) + Math.abs(dy);
      if (this.view.room !== null && !this.view.lens) this.roomYaw = THREE.MathUtils.clamp(this.roomYaw - dx * 0.003, -0.55, 0.55);
      else this.yaw -= dx * 0.005;
      this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.004, this.view.lens ? -0.9 : -0.3, 1.1);
    }, this.canvas);
    on("pointerup", () => {
      if (this.drag && this.drag.moved < 6 && this.view.lens) this.capture();
      this.drag = null;
    }, this.canvas);
    on("pointercancel", () => (this.drag = null), this.canvas);
    on("wheel", (e) => {
      e.preventDefault();
      if (this.view.lens) this.fov = THREE.MathUtils.clamp(this.fov + e.deltaY * 0.04, 20, 75);
      else this.dist = THREE.MathUtils.clamp(this.dist + e.deltaY * 0.01, 3, 11);
    }, this.canvas);
  }

  private resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.composer?.setPixelRatio(this.renderer.getPixelRatio());
    this.composer?.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // ------------------------------------------------------------ loop
  private frame(time: number) {
    this.timer.update(time);
    const raw = this.timer.getDelta();
    const dt = Math.min(raw, 0.05);
    const t = this.timer.getElapsed();

    // Drop to the light profile by itself if the machine struggles.
    if (this.view.quality === "high" && ++this.frames > 90 && !document.hidden) {
      this.slowFrames = raw > 0.034 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 1);
      if (this.slowFrames > 90) {
        this.toggleQuality();
        this.toast("Switched to Low detail to keep things smooth.");
      }
    }

    this.cooldown = Math.max(0, this.cooldown - dt);
    this.boost = Math.max(0, this.boost - dt);
    this.movePlayer(dt);
    const p = this.player.root.position;
    this.cat.update(dt, this.player.root, this.camera);

    if (this.view.room === null) this.updateStreet(dt, t, p);
    else this.updateRoom(dt, t, this.view.room);

    this.findSpot();
    this.updateCamera(dt, t);
    this.composer.render();
  }

  private movePlayer(dt: number) {
    const root = this.player.root;
    const k = this.keys;
    const frozen = !!this.view.panel || !this.view.started;
    let ix = (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0) - (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0) + this.stick.x;
    let iz = (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) - (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0) - this.stick.y;
    if (frozen) ix = iz = 0;
    const len = Math.hypot(ix, iz);
    const sprint = k.has("ShiftLeft") || k.has("ShiftRight");
    const speed = (sprint ? 6.4 : 3.2) * (this.boost ? 1.45 : 1) * (this.view.lens ? 0.5 : 1);
    const room = this.view.room;

    if (len > 0.1) {
      this.bench = 0;
      const yaw = room === null || this.view.lens ? this.yaw : this.roomYaw;
      const n = Math.min(1, len) / len;
      const dx = (-Math.sin(yaw) * iz + Math.cos(yaw) * ix) * n;
      const dz = (-Math.cos(yaw) * iz - Math.sin(yaw) * ix) * n;
      const solids: Box[] = room === null ? this.layout.colliders : [...this.layout.rooms[room].solids, npcBox(this.layout.rooms[room].npc)];
      const free = (x: number, z: number) =>
        !solids.some(([a, b, c, d]) => x > a - 0.25 && x < c + 0.25 && z > b - 0.25 && z < d + 0.25);
      const limit = room === null ? [-40, 36.4, -7.3, 7.3] : [-4.85, 4.85, -3.9, 4.2];
      const nx = THREE.MathUtils.clamp(root.position.x + dx * speed * dt, limit[0], limit[1]);
      const nz = THREE.MathUtils.clamp(root.position.z + dz * speed * dt, limit[2], limit[3]);
      if (free(nx, root.position.z)) root.position.x = nx;
      if (free(root.position.x, nz)) root.position.z = nz;
      turn(root, Math.atan2(dx, dz), dt * 12);
      const before = Math.floor(this.phase / Math.PI);
      this.phase += dt * speed * 2.6;
      if (Math.floor(this.phase / Math.PI) !== before && this.lift === 0) {
        this.sound.step();
        if (room === null) this.street.ripple(root.position.x, root.position.z);
      }
    }
    walkCycle(this.player, this.phase, len > 0.1 ? (sprint ? 1.25 : 0.85) : 0);

    this.velY -= 14 * dt;
    this.lift = Math.max(0, this.lift + this.velY * dt);
    if (this.lift === 0) this.velY = 0;
    const onWalk = room === null && Math.abs(root.position.z) > 4;
    root.position.y = (onWalk ? 0.12 : 0) + this.lift;
    this.player.torso.position.y = 0.82 + Math.sin(this.phase * 2) * 0.02 * (len > 0.1 ? 1 : 0);
    if (this.bench) {
      this.player.legL.rotation.x = this.player.legR.rotation.x = -1.5;
      root.position.y = -0.15;
    }
  }

  private updateStreet(dt: number, t: number, p: THREE.Vector3) {
    const progress = this.view.progress;
    this.street.update(dt, p, this.camera, progress.finale);
    if (this.rifts.update(dt, t, p, !this.view.started || !!this.view.panel || progress.finale)) {
      this.toast("A small rift has opened on the street. Get close and press F.");
    }
    const hit = this.street.collect(p, progress.fireflies, this.view.lens || progress.trust >= 3);
    if (hit >= 0) {
      progress.fireflies.push(hit);
      progress.xp += 25;
      progress.shards++;
      this.sound.chime();
      this.banner(`MEMORY ${progress.fireflies.length} / ${FIREFLIES.length}`, FIREFLIES[hit].memory);
      this.commit();
    }
    if (!progress.finale && sealCount(progress) === STORIES.length && p.x > 35.5 && Math.abs(p.z) < 3) {
      progress.finale = true;
      this.sound.rankUp();
      this.commit();
      this.open({ type: "finale" });
    }
  }

  private updateRoom(dt: number, t: number, story: number) {
    const state = this.view.progress.stories[story];
    const data = this.layout.rooms[story];
    this.echo[story].forEach((o) => {
      o.visible = this.view.lens || state.found.includes(2);
      o.position.y = data.clues[2][1] + (state.found.includes(2) ? 0 : 0.12 + Math.sin(t * 2) * 0.05);
    });
    this.marks.forEach((s, k) => {
      const pos = k < 3 ? data.clues[k] : data.npc;
      const show = k < 3 ? !state.found.includes(k) && (k !== 2 || this.view.lens) : !state.done && state.found.length === 3;
      s.visible = show && !this.view.lens === (k !== 2);
      s.position.set(pos[0], (k < 3 ? pos[1] + 0.85 : 2.35) + Math.sin(t * 3 + k) * 0.07, pos[2]);
    });
    const npc = this.npcs[story];
    const p = this.player.root.position;
    npc.torso.scale.y = 1 + Math.sin(t * 1.8) * 0.012;
    const want = Math.atan2(p.x - npc.root.position.x, p.z - npc.root.position.z);
    npc.head.rotation.y = THREE.MathUtils.damp(npc.head.rotation.y, THREE.MathUtils.clamp(want, -1, 1), 4, dt);
    npc.head.rotation.z = Math.sin(t * 0.7) * 0.04;
  }

  private findSpot() {
    const p = this.player.root.position;
    const spots: Spot[] = [];
    const story = this.view.room;
    const catPos = this.cat.root.position;
    if (this.cat.mode !== "ride") spots.push({ x: catPos.x, z: catPos.z, r: 1.15, label: "Miso the cat", run: () => this.open({ type: "cat" }) });
    else spots.push({ x: p.x, z: p.z, r: 1, label: "Miso, on your shoulder", run: () => this.open({ type: "cat" }) });

    if (story === null) {
      for (const d of this.layout.doors)
        spots.push({ x: d.x, z: d.z, r: 1.5, label: `Enter ${BUILDING_NAMES[d.building]}`, run: () => this.open({ type: "elevator", building: d.building }) });
      for (const i of this.layout.interact) {
        const at = { x: i.x, z: i.z, r: 1.2 };
        if (i.type === "vending") spots.push({ ...at, label: "Vending machine", run: () => this.open({ type: "vending" }) });
        if (i.type === "taxi") spots.push({ ...at, r: 1.6, label: "Hail the night taxi", run: () => this.open({ type: "taxi" }) });
        if (i.type === "bench")
          spots.push({ ...at, label: this.bench ? "Stand up" : "Sit and watch the city", run: () => {
            this.bench = this.bench ? 0 : 1;
            if (this.bench) {
              p.set(i.x, p.y, i.z + (i.z < 0 ? -0.75 : 0.75));
              this.player.root.rotation.y = i.z < 0 ? 0 : Math.PI;
              this.toast("You sit. Somewhere above, a kettle whistles and a train goes by.");
            }
          } });
        if (i.type === "signal")
          spots.push({ ...at, label: "Press the crossing button", run: () => {
            this.sound.blip();
            this.toast(this.street.pressSignal() ? "Please wait… the lights are changing." : "Already on its way.");
          } });
      }
      const w = this.street.walkerNear(p);
      if (w) spots.push({ x: p.x, z: p.z, r: 2, label: "Say good evening", run: () => this.toast(this.street.greet(w, p)) });
    } else {
      const data = this.layout.rooms[story];
      const state = this.view.progress.stories[story];
      data.clues.forEach((c, k) => {
        if (k === 2 && !this.view.lens && !state.found.includes(2)) return;
        spots.push({ x: c[0], z: c[2], r: 1.75, penalty: state.found.includes(k) ? 0.7 : 0, label: `Examine: ${STORIES[story].clues[k].name}`, run: () => this.examine(story, k) });
      });
      spots.push({
        x: data.npc[0], z: data.npc[2], r: 2.3, label: `Talk to ${STORIES[story].resident}`,
        run: () => this.open({ type: "talk", story, choice: null }),
      });
      spots.push({ x: p.x, z: 4.2, r: 0.9, label: "Leave the room", run: () => this.leaveRoom() });
    }

    let best: Spot | null = null;
    let score = Infinity;
    for (const s of spots) {
      const d = Math.hypot(s.x - p.x, s.z - p.z) / s.r;
      // The cat is always underfoot, so anything else in reach wins over it.
      const weighted = d + (s.label.startsWith("Miso") ? 0.9 : (s.penalty ?? 0));
      if (d < 1 && weighted < score) [best, score] = [s, weighted];
    }
    this.spot = best;
    const prompt = best && this.view.started && !this.view.panel ? best.label : null;
    if (prompt !== this.view.prompt) this.emit({ prompt });
  }

  private examine(story: number, clue: number) {
    const state = this.view.progress.stories[story];
    if (!state.found.includes(clue)) {
      state.found.push(clue);
      this.view.progress.xp += 15;
      this.sound.chime();
      this.commit();
    }
    this.open({ type: "clue", story, clue });
  }

  private updateCamera(dt: number, t: number) {
    const p = this.player.root.position;
    const cam = this.camera;
    const lens = this.view.lens;
    this.player.root.visible = !lens;
    let fov = 55;
    if (lens) {
      fov = this.fov;
      cam.position.set(p.x, p.y + 1.55, p.z);
      const up = -(this.pitch - 0.28);
      cam.lookAt(p.x - Math.sin(this.yaw) * Math.cos(up), p.y + 1.55 + Math.sin(up), p.z - Math.cos(this.yaw) * Math.cos(up));
    } else if (this.view.room !== null) {
      const portrait = Math.max(1, 1.25 / cam.aspect);
      const d = 8.6 * Math.min(portrait, 1.7);
      const goal = new THREE.Vector3(Math.sin(this.roomYaw) * d + p.x * 0.25, 4.6 * Math.min(portrait, 1.3), Math.cos(this.roomYaw) * d);
      cam.position.lerp(goal, 1 - Math.exp(-dt * 6));
      cam.lookAt(p.x * 0.3, 0.9, -0.7);
      fov = 50;
    } else {
      // Title screen and bench use a slow cinematic drift.
      const idle = !this.view.started;
      const yaw = idle ? -Math.PI / 2 + Math.sin(t * 0.12) * 0.25 : this.bench ? this.yaw + Math.sin(t * 0.15) * 0.6 : this.yaw;
      const pitch = idle ? 0.04 : this.pitch;
      let d = idle ? 9 : this.dist;
      const dirX = Math.sin(yaw) * Math.cos(pitch), dirZ = Math.cos(yaw) * Math.cos(pitch);
      const head = new THREE.Vector3(p.x, p.y + 1.5, p.z);
      // Pull the camera in before it passes through a building.
      for (const [a, b, c, e] of this.layout.colliders) {
        if (c - a < 3 || e - b < 3) continue;
        const hit = rayBox(head.x, head.z, dirX, dirZ, a - 0.3, b - 0.3, c + 0.3, e + 0.3);
        if (hit !== null && hit < d) d = Math.max(1.2, hit);
      }
      const goal = new THREE.Vector3(head.x + dirX * d, Math.max(0.7, head.y + Math.sin(pitch) * d), head.z + dirZ * d);
      if (idle) goal.set(-24 + Math.sin(t * 0.09) * 3, 3.4, Math.sin(t * 0.13) * 1.4);
      cam.position.lerp(goal, this.frames < 2 || idle ? 1 : 1 - Math.exp(-dt * 10));
      // Looking below the horizon line tips the view up the high-rises.
      const up = 0.55 + Math.max(0, 0.16 - pitch) * 14 + (idle ? 1.2 : 0);
      if (idle) cam.lookAt(10, 9, 0);
      else cam.lookAt(head.x - Math.sin(yaw) * 2, head.y + up, head.z - Math.cos(yaw) * 2);
    }
    if (Math.abs(cam.fov - fov) > 0.05) {
      cam.fov = THREE.MathUtils.damp(cam.fov, fov, 10, dt);
      cam.updateProjectionMatrix();
    }
  }

  level() {
    return levelOf(this.view.progress.xp);
  }

  dispose() {
    this.disposed = true;
    this.renderer.setAnimationLoop(null);
    this.cleanup.forEach((f) => f());
    this.sound.dispose();
    for (const scene of [this.cityScene, this.roomScene])
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.LineSegments) {
          o.geometry.dispose();
          for (const m of [o.material].flat()) m.dispose();
        }
      });
    this.composer?.dispose();
    this.renderer.dispose();
  }
}

function npcBox(n: [number, number, number]): Box {
  return [n[0] - 0.25, n[2] - 0.25, n[0] + 0.25, n[2] + 0.25];
}

/** Distance along a 2D ray to an axis-aligned box, or null. */
function rayBox(x: number, z: number, dx: number, dz: number, x0: number, z0: number, x1: number, z1: number) {
  const tx0 = (x0 - x) / dx, tx1 = (x1 - x) / dx;
  const tz0 = (z0 - z) / dz, tz1 = (z1 - z) / dz;
  const near = Math.max(Math.min(tx0, tx1), Math.min(tz0, tz1));
  const far = Math.min(Math.max(tx0, tx1), Math.max(tz0, tz1));
  return far >= near && near > 0 ? near : null;
}
