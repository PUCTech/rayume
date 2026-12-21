// The landing's opening, in three.js (loaded by stage.tsx once the page is up). One sheet of paper goes through three
// acts as the page scrolls: 0, it floats beside the headline and is rewritten for a job; 1, it lies back and comes
// apart into the job's words, the facts and the page; 2, it closes and deals out a version for every job.
// Everything is placed in CSS pixels, from the page's own layout, and converted once (`k`), so the 3D always lines up
// with the HTML around it.
import {
  AmbientLight,
  CanvasTexture,
  DataTexture,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  RedFormat,
  Scene,
  Shape,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type Texture,
} from "three";
import { MARK_D } from "../../logo";
import { canvas, drawChip, drawHeader, drawSlip, H, layout, SLIP_W, W, type Chip, type PageText, type Slip } from "./paper";
import type { Version } from "./versions";

export type Rect = { x: number; y: number; w: number };
export type StageLayout = {
  width: number;
  height: number;
  phone: boolean;
  hero: Rect; // the page's place beside the headline: centre and width
  apart: Rect; // where it comes apart
  fan: { top: number; left: number; width: number }; // the room under the last act's words
};
export type Dealt = { version: Version; label: string };
export type Frame = { act: number; layers: [number, number][] }; // each layer's left edge on screen, top layer first
type Options = { face: string; text: PageText; versions: Version[]; dealt: Dealt[]; master: string; layout: StageLayout; onFrame: (f: Frame) => void; onLost: () => void };

const u = 1 / W; // the page is one unit wide
const ACCENT = "#271bf4"; // accent-deep: the page is always light paper, so the token's light value
const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => ((t = clamp(t)), t * t * t * (t * (t * 6 - 15) + 10));
const out = (t: number) => 1 - Math.pow(1 - clamp(t), 4);
const settle = (t: number) => ((t = clamp(t)), 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2)); // eases out just past its place

type Pose = { x: number; y: number; z: number; w: number; rx: number; ry: number; rz: number };
const mix = (a: Pose, b: Pose, t: number): Pose => ({
  x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t), w: lerp(a.w, b.w, t), rx: lerp(a.rx, b.rx, t), ry: lerp(a.ry, b.ry, t), rz: lerp(a.rz, b.rz, t),
});

// a sheet with one corner lifting, below everything printed on it
function paperGeometry() {
  const g = new PlaneGeometry(1, H * u, 36, 45);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const d = Math.max(0, p.getX(i) - p.getY(i) - 0.88);
    p.setZ(i, d * d * 1.9);
  }
  g.computeVertexNormals();
  return g;
}

// a soft-edged rectangle, for the shadow the sheet throws on the water
function shadowTexture() {
  const n = 64;
  const data = new Uint8Array(n * n);
  const edge = (i: number) => smooth(Math.min(i, n - 1 - i) / (n * 0.3));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) data[y * n + x] = 255 * edge(x) * edge(y);
  const t = new DataTexture(data, n, n, RedFormat);
  t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

function keyGeometry(w: number, h: number) {
  const r = 9 * u;
  const [x, y] = [w / 2, h / 2];
  const s = new Shape();
  s.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y).lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  return new ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.0015, bevelSegments: 2, curveSegments: 5 });
}

const REST = 0.0025; // a slip lies this far over the page
const LIFT = 0.028; // and one of the job's words this far over its slip

type Flight = { t: number; delay: number };
type SlipMesh = { slip: Slip; group: Group; front: Mesh; back: Mesh; tex: Texture; next?: { slip: Slip; tex: Texture }; from: number; flight?: Flight };
type KeyMesh = { group: Group; x: number; y: number; flight?: Flight; leaving?: boolean; phase: number; dispose: () => void };

export async function mount(el: HTMLCanvasElement, o: Options) {
  const renderer = new WebGLRenderer({ canvas: el, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const scene = new Scene();
  const camera = new PerspectiveCamera(28, 1, 1, 40);
  const D = 10;
  camera.position.z = D;
  const span = 2 * D * Math.tan((camera.fov * Math.PI) / 360); // world units down the viewport, at the page's depth

  const trash = new Set<{ dispose(): void }>();
  const keep = <T extends { dispose(): void }>(x: T) => (trash.add(x), x);
  const drop = (x: { dispose(): void }) => (trash.delete(x), x.dispose());
  const texture = (c: HTMLCanvasElement) => {
    const t = keep(new CanvasTexture(c));
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = aniso;
    return t;
  };

  scene.add(new AmbientLight("#eef4ff", 2.05));
  const sun = new DirectionalLight("#fffaf2", 1.35);
  sun.position.set(-3.2, 5, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(o.layout.phone ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 4, bottom: -4, near: 1, far: 20 });
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0012;
  sun.shadow.normalBias = 0.012;
  scene.add(sun);

  const paper = keep(paperGeometry());
  const plane = keep(new PlaneGeometry(1, 1));
  const shade = keep(shadowTexture());

  // One page: the paper and its printed header, five slips, and the job's words standing on them
  class Sheet {
    root = new Group();
    slips: SlipMesh[] = [];
    keys: KeyMesh[] = [];
    apart = 0;
    shown: Version;
    private shadow: Mesh<PlaneGeometry, MeshBasicMaterial>;

    constructor(version: Version, header: Texture, marked: boolean) {
      this.shown = version;
      const page = new Mesh(paper, keep(new MeshLambertMaterial({ map: header, side: DoubleSide })));
      page.receiveShadow = page.castShadow = true;
      this.shadow = new Mesh(plane, keep(new MeshBasicMaterial({ color: "#0c1a33", alphaMap: shade, transparent: true, opacity: 0.3, depthWrite: false })));
      this.shadow.scale.set(1.32, H * u * 1.26, 1);
      this.shadow.renderOrder = -1;
      this.root.add(this.shadow, page);
      for (const slip of layout(version, o.face, o.text, marked)) this.slips.push(this.slip(slip));
      if (marked) this.slips.forEach((s) => s.slip.chips.forEach((c) => this.keys.push(this.key(c))));
      scene.add(this.root);
    }

    private face(tex: Texture) {
      return new Mesh(plane, keep(new MeshLambertMaterial({ map: tex })));
    }
    private size(m: Mesh, h: number) {
      m.scale.set(SLIP_W * u, h * u, 1);
    }
    private centre = (s: { y: number; h: number }) => (H / 2 - s.y - s.h / 2) * u;

    private slip(slip: Slip): SlipMesh {
      const tex = texture(drawSlip(slip));
      const [front, back] = [this.face(tex), this.face(tex)];
      this.size(front, slip.h);
      back.rotation.x = Math.PI;
      back.visible = false;
      const group = new Group();
      group.add(front, back);
      front.receiveShadow = back.receiveShadow = true;
      this.root.add(group);
      return { slip, group, front, back, tex, from: this.centre(slip) };
    }

    private key(c: Chip, flight?: Flight): KeyMesh {
      const group = new Group();
      const body = keep(keyGeometry(c.w * u, c.h * u));
      const material = keep(new MeshStandardMaterial({ color: ACCENT, roughness: 0.38, metalness: 0 }));
      const cap = new Mesh(body, material);
      cap.castShadow = true;
      const tex = texture(drawChip(c, o.face));
      const ink = keep(new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
      const word = new Mesh(plane, ink);
      word.scale.set(c.w * u, c.h * u, 1);
      word.position.z = 0.0145;
      group.add(cap, word);
      group.visible = !flight;
      this.root.add(group);
      return { group, x: (c.x + c.w / 2 - W / 2) * u, y: (H / 2 - c.y - c.h / 2) * u, flight, phase: c.x * 0.013 + c.y * 0.007, dispose: () => [body, material, tex, ink].forEach(drop) };
    }

    // lands whatever is still in the air
    private land(s: SlipMesh) {
      if (s.next) {
        drop(s.tex);
        s.slip = s.next.slip;
        s.tex = s.next.tex;
        (s.front.material as MeshLambertMaterial).map = s.tex;
        this.size(s.front, s.slip.h);
        s.next = undefined;
      }
      s.from = this.centre(s.slip);
      s.flight = undefined;
      s.back.visible = false;
      s.group.rotation.x = 0;
    }

    // Rewrites the page for another job: its words fly off, the slips lift, turn over to the new wording and settle in
    // the new order, and the new job's words drop onto them
    show(version: Version, marked: boolean) {
      if (version === this.shown) return;
      this.shown = version;
      const target = layout(version, o.face, o.text, marked);
      this.keys = this.keys.filter((k) => !k.leaving || (this.root.remove(k.group), k.dispose(), false));
      this.keys.forEach((k, i) => Object.assign(k, { leaving: true, flight: { t: 0, delay: i * 0.02 } }));
      this.slips.forEach((s) => {
        this.land(s);
        const slip = target.find((x) => x.id === s.slip.id)!;
        const turns = slip.key !== s.slip.key;
        const order = target.indexOf(slip);
        s.next = { slip, tex: texture(drawSlip(slip)) };
        if (turns) {
          (s.back.material as MeshLambertMaterial).map = s.next.tex;
          this.size(s.back, slip.h);
          s.back.visible = true;
        }
        s.flight = { t: 0, delay: 0.12 + order * 0.085 };
      });
      if (marked) target.flatMap((s) => s.chips).forEach((c, i) => this.keys.push(this.key(c, { t: 0, delay: 0.85 + i * 0.07 })));
    }

    place(p: Pose, k: number, time: number, dt: number) {
      const s = p.w * k;
      this.root.scale.setScalar(s);
      this.root.position.set(p.x * k, p.y * k, p.z);
      this.root.rotation.set(p.rx, p.ry, p.rz);
      this.shadow.position.set(0.05, -0.09, -0.16 - this.apart * 0.1);

      this.slips.forEach((m, i) => {
        let z = REST + this.apart * (0.3 + 0.012 * (4 - i));
        let y = this.centre(m.slip);
        let lift = this.apart;
        if (m.flight) {
          m.flight.t += dt;
          const t = clamp((m.flight.t - m.flight.delay) / 0.95);
          const e = smooth(t);
          y = lerp(m.from, this.centre(m.next!.slip), e);
          const arc = Math.sin(Math.PI * e);
          z += arc * (0.2 + 0.03 * i);
          lift = Math.max(lift, arc);
          if (m.back.visible) m.group.rotation.x = Math.PI * e;
          if (t === 1) this.land(m);
        }
        m.group.position.set(0, y, z);
        m.front.castShadow = m.back.castShadow = lift > 0.02;
      });

      for (const c of this.keys) {
        const over = REST + LIFT + this.apart * 0.62 + Math.sin(time * 1.3 + c.phase) * (0.004 + this.apart * 0.012);
        let [x, y, z, size] = [c.x, c.y, over, 1];
        if (c.flight) {
          c.flight.t += dt;
          const t = clamp((c.flight.t - c.flight.delay) / (c.leaving ? 0.42 : 0.8));
          c.group.visible = t > 0 || !!c.leaving;
          if (c.leaving) {
            const e = t * t;
            z += e * 0.55;
            y += e * 0.12;
            size = 1 - e;
          } else {
            // from above the page, where the job was picked
            const e = settle(t);
            x = lerp(c.x * 0.35, c.x, e);
            y = lerp(H * u * 0.62, c.y, e);
            z += (1 - out(t)) * 0.5 + Math.sin(Math.PI * clamp(t)) * 0.16;
            size = lerp(0.4, 1, out(t));
            c.group.rotation.z = (1 - out(t)) * (c.phase % 2 > 1 ? 0.5 : -0.5);
          }
          if (t === 1) {
            c.flight = undefined;
            c.group.rotation.z = 0;
            if (c.leaving) {
              this.root.remove(c.group);
              c.dispose();
            }
          }
        }
        c.group.position.set(x, y, z);
        c.group.scale.setScalar(Math.max(size, 0.001));
      }
      this.keys = this.keys.filter((c) => !c.leaving || c.flight);
    }

    // where the line that names a layer ends: 0 the job's word nearest the names, 1 a fact, 2 the page
    edge(layer: number, v: Vector3) {
      // the page lies turned by rz, so "nearest" is the least x after that turn
      const [c, s] = [Math.cos(this.root.rotation.z), Math.sin(this.root.rotation.z)];
      const side = (k: KeyMesh) => k.x * c - k.y * s;
      const near = this.keys.filter((k) => !k.leaving).sort((a, b) => side(a) - side(b))[0];
      if (layer === 0 && near) v.copy(near.group.position);
      else if (layer === 1) v.copy(this.slips.at(-1)!.group.position).setX(-SLIP_W * u * 0.5);
      else v.set(-0.5, -H * u * 0.36, 0);
      return this.root.localToWorld(v);
    }
  }

  // the name over a dealt version: the company's glyph in its own colour, on a white pill
  async function pill(label: string, logo?: { src: string; color: string }) {
    const size = 44;
    const face = getComputedStyle(document.body).fontFamily;
    let glyph: HTMLCanvasElement | undefined;
    if (logo) {
      const img = new Image(96, 96);
      img.src = logo.src;
      await img.decode();
      glyph = canvas(48, 48, (c) => {
        c.drawImage(img, 0, 0, 48, 48);
        c.globalCompositeOperation = "source-in";
        c.fillStyle = logo.color;
        c.fillRect(0, 0, 48, 48);
      });
    } else
      glyph = canvas(48, 48, (c) => {
        c.scale(48 / 243, 48 / 243);
        c.translate(30, 0);
        c.fillStyle = ACCENT;
        c.fill(new Path2D(MARK_D), "evenodd");
      });
    const probe = document.createElement("canvas").getContext("2d")!;
    probe.font = `500 ${size}px ${face}`;
    const [w, h] = [probe.measureText(label).width + 150, 92];
    const tex = texture(
      canvas(w, h, (c) => {
        c.fillStyle = "#fff";
        c.beginPath();
        c.roundRect(1, 1, w - 2, h - 2, h / 2);
        c.fill();
        c.drawImage(glyph, 30, 23, 46, 46);
        c.fillStyle = "#161b22";
        c.font = probe.font;
        c.fillText(label, 92, 61);
      }),
    );
    const m = new Mesh(plane, keep(new MeshBasicMaterial({ map: tex, transparent: true })));
    m.scale.set(w * u * 1.15, h * u * 1.15, 1);
    // on a phone the pages stand in a file, so the name moves to a tab on the left and leaves his name readable
    m.position.set(o.layout.phone ? (w * u * 1.15 - 1) / 2 : 0, (H / 2 + 74) * u, 0.05);
    return m;
  }

  const header = texture(canvas(W, H, drawHeader(o.face, o.text)));
  const main = new Sheet(o.versions[0], header, false);
  const mainPill = await pill(o.master);
  main.root.add(mainPill);
  const dealt = await Promise.all(
    o.dealt.map(async (d) => {
      const s = new Sheet(d.version, header, true);
      s.root.add(await pill(d.label, d.version.company && { src: d.version.company.logo, color: d.version.company.brand }));
      s.root.visible = false;
      return s;
    }),
  );

  let L = o.layout;
  let k = 1;
  const resize = (l: StageLayout) => {
    L = l;
    k = span / l.height;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(l.width, l.height, false);
    camera.aspect = l.width / l.height;
    camera.updateProjectionMatrix();
  };
  resize(L);

  // CSS pixels from the top left, to the camera's from the centre
  const at = (r: Rect, rest: Partial<Pose>): Pose => ({ x: r.x - L.width / 2, y: L.height / 2 - r.y, z: 0, w: r.w, rx: 0, ry: 0, rz: 0, ...rest });
  const heroPose = () => at(L.hero, L.phone ? { rx: -0.1, ry: -0.14, rz: 0.015 } : { rx: -0.1, ry: -0.36, rz: 0.045 });
  const apartPose = () => at(L.apart, { rx: -0.92, rz: 0.56, z: -0.4 });
  // place n of the deal: 0 is the master, in the middle and nearest; the versions go out from it, two a side
  const SEATS = [0, -1, 1, -2, 2];
  const fanPose = (n: number): Pose => {
    const { top, left, width } = L.fan;
    const room = L.height - top;
    if (L.phone) {
      // a drawer of files: the master in front, each version's head showing over the one before
      const w = Math.min(width * 0.74, room * 0.62);
      const step = Math.min(w * 0.23, room * 0.15);
      return at({ x: L.width / 2, y: top + 58 + step * (4 - n) + (w * H) / W / 2, w: w * (1 - n * 0.02) }, { z: -n * 0.34, rx: -0.12 });
    }
    const seat = SEATS[n];
    const far = Math.abs(seat);
    const w = Math.min(width / 3.55, (room * 0.86) / 1.26);
    return at(
      { x: left + width / 2 + seat * width * (0.205 - far * 0.006), y: top + 84 + (w * 1.26) / 2 + far * far * w * 0.045, w },
      { z: (n ? 0 : 0.5) - far * 0.32, ry: -seat * 0.2, rz: -seat * 0.045, rx: -0.06 },
    );
  };

  let [target, act, picked] = [0, 0, 0];
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let [last, time, frame, running, entered] = [0, 0, 0, false, 0];
  const v = new Vector3();
  const layers: [number, number][] = [[0, 0], [0, 0], [0, 0]];

  function draw(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    entered += dt;
    act += (target - act) * (1 - Math.exp(-dt * 9));
    if (Math.abs(target - act) < 0.0004) act = target;
    pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt * 5));
    pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt * 5));

    // which wording the page wears: the picked job, some job while it's apart, the master once it deals
    const want = act > 1.12 ? 0 : act > 0.25 ? picked || 1 : picked;
    main.show(o.versions[want], want > 0);

    const a = smooth(act);
    const deal = clamp(act - 1);
    const b = smooth(deal * 1.25);
    const pose = act <= 1 ? mix(heroPose(), apartPose(), a) : mix(apartPose(), fanPose(0), b);
    main.apart = act <= 1 ? smooth((act - 0.45) / 0.55) : 1 - smooth(deal * 2.4);
    // it floats: a slow swell, and a lean toward the pointer that fades as the acts take over
    const loose = 1 - 0.65 * a;
    pose.y += Math.sin(time * 0.9) * 5 * loose + (1 - out(entered / 1.1)) * -36;
    pose.rx += Math.sin(time * 0.7) * 0.012 + pointer.y * 0.09 * loose;
    pose.ry += Math.cos(time * 0.6) * 0.014 + pointer.x * 0.13 * loose;
    main.place(pose, k, time, dt);
    (mainPill.material as MeshBasicMaterial).opacity = smooth((deal - 0.55) / 0.3);
    mainPill.visible = deal > 0.55;

    dealt.forEach((s, i) => {
      const n = i + 1;
      const e = smooth((deal - 0.3 - i * 0.055) / 0.5);
      s.root.visible = e > 0;
      if (!e) return;
      const to = fanPose(n);
      const p = mix({ ...pose, z: pose.z - 0.05 * n }, to, e);
      p.y += Math.sin(Math.PI * e) * 46 + Math.sin(time * 0.8 + n * 1.4) * 3.5 * e;
      p.rx += pointer.y * 0.03;
      p.ry += pointer.x * 0.05;
      s.place(p, k, time, dt);
    });

    // the lamp follows the page, so its shadows stay sharp wherever it is
    sun.target.position.set(act > 1.2 ? 0 : pose.x * k, act > 1.2 ? 0 : pose.y * k, 0);
    sun.position.set(sun.target.position.x - 3.2, sun.target.position.y + 5, 8);
    sun.target.updateMatrixWorld();

    renderer.render(scene, camera);
    if (act > 0.3 && act < 1.6)
      for (const i of [0, 1, 2]) {
        main.edge(i, v).project(camera);
        layers[i] = [((v.x + 1) / 2) * L.width, ((1 - v.y) / 2) * L.height];
      }
    o.onFrame({ act, layers });
  }
  const loop = (now: number) => {
    draw(now);
    if (running) frame = requestAnimationFrame(loop);
  };
  const run = (on: boolean) => {
    if (on === running) return;
    running = on;
    cancelAnimationFrame(frame);
    if (on) {
      last = performance.now();
      frame = requestAnimationFrame(loop);
    }
  };

  const lost = (e: Event) => (e.preventDefault(), run(false), o.onLost());
  el.addEventListener("webglcontextlost", lost);
  await renderer.compileAsync(scene, camera);
  last = performance.now();

  return {
    resize,
    run,
    pick: (i: number) => (picked = i),
    scrollTo: (a: number, jump = false) => ((target = a), jump && (act = a)),
    lean: (x: number, y: number) => ((pointer.tx = x), (pointer.ty = y)),
    destroy() {
      run(false);
      el.removeEventListener("webglcontextlost", lost);
      trash.forEach((x) => x.dispose());
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}
export type Stage3D = Awaited<ReturnType<typeof mount>>;
