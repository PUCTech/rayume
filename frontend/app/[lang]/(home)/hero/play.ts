import { BufferAttribute, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, Color, CylinderGeometry, DirectionalLight, DoubleSide, Group, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, NoColorSpace, PCFShadowMap, PlaneGeometry, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector3 } from "three";
import { makeManta } from "./manta";
import { makeSky } from "./sky";
import { spectrum, type Build } from "./stage";

const TAU = Math.PI * 2;
const LOOP = 8.4;
const OUT = [0.9, 3.9];
const HOME = [5.1, 8.1];
const DOTS = 16;
const greens = ["#c8f59a", "#5fe0a0", "#22bf7d", "#12a06a"].map((c) => new Color().setStyle(c, NoColorSpace));
const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const bump = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin((Math.PI * (t - a)) / (b - a)));
const pop = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2);
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

function dart() {
  const [nose, l, a, keel, b, r] = [[0, 0.02, 0.56], [-0.4, 0.1, -0.4], [-0.045, 0.02, -0.42], [0, -0.2, -0.36], [0.045, 0.02, -0.42], [0.4, 0.1, -0.4]];
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array([nose, a, l, nose, keel, a, nose, b, keel, nose, r, b].flat()), 3));
  g.computeVertexNormals();
  const mesh = new Mesh(g, new MeshStandardMaterial({ color: "#4a40ff", roughness: 0.55, flatShading: true, side: DoubleSide }));
  mesh.castShadow = true;
  return mesh;
}

export const play: Build = ({ scene, camera, renderer, still, redraw, page }) => {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const sky = makeSky();
  const tones = spectrum.map((c) => c.clone());
  sky.uniforms.uColors.value = tones;
  const dusk = { value: 0 };
  const world = new Group();
  scene.add(sky.mesh, world, new HemisphereLight("#ffffff", "#d9d3ff", 2.35));
  const sun = new DirectionalLight("#ffffff", 1.9);
  sun.position.set(-2.4, 4.2, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.002;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -4.5, right: 4.5, top: 3, bottom: -3, near: 1, far: 14 });
  scene.add(sun);

  const cv = new Group();
  world.add(cv);
  const [w, h] = [1.72, 2.226];
  const front = new PlaneGeometry(w, h, 24, 1);
  const rear = new PlaneGeometry(w, h, 24, 1).rotateY(Math.PI);
  const print = new MeshStandardMaterial({ color: "#ffffff", roughness: 0.95 });
  const sheet = new Mesh(front, print);
  sheet.receiveShadow = true;
  sheet.castShadow = true;
  const plain = new Mesh(rear, new MeshStandardMaterial({ color: "#f3f2fb", roughness: 0.95 }));
  cv.add(sheet, plain);
  page("jake").then((t) => {
    t.colorSpace = SRGBColorSpace;
    print.map = t;
    print.needsUpdate = true;
    redraw();
  });
  const shade = new Mesh(
    new PlaneGeometry(5, 5.4),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uPaid: dusk },
      vertexShader: "varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: "varying vec2 p; uniform float uPaid; void main() { vec2 q = abs(p) - vec2(.72, .96); float d = max(0., length(max(q, 0.)) + min(max(q.x, q.y), 0.)); gl_FragColor = vec4(mix(vec3(.09, .06, .42), vec3(.02, .26, .15), uPaid), .34 * exp(-d * d * 7.)); }",
    }),
  );
  shade.position.set(0.1, -0.24, -0.5);
  shade.renderOrder = -1;
  world.add(shade);

  const seal = new Group();
  const ink = new MeshStandardMaterial({ color: "#17a566", roughness: 0.4 });
  const tick = new MeshStandardMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 0.5 });
  const disc = new Mesh(new CylinderGeometry(0.34, 0.34, 0.07, 56).rotateX(Math.PI / 2), ink);
  const [short, long] = [0.13, 0.27].map((l) => new Mesh(new CapsuleGeometry(0.032, l, 6, 12), tick));
  short.position.set(-0.1, -0.035, 0.05);
  short.rotation.z = Math.PI / 4;
  long.position.set(0.055, 0.015, 0.05);
  long.rotation.z = -Math.PI / 5;
  disc.castShadow = true;
  seal.add(disc, short, long);
  seal.position.set(w / 2 - 0.12, -h / 2 + 0.2, 0.12);
  seal.visible = false;
  cv.add(seal);

  const nina = makeManta({ skin: "#a68bff", deep: "#7d5fe0", wears: "glasses" });
  const zeca = makeManta({ skin: "#ff8069", deep: "#d9543e", wears: "band" });
  const plane = dart();
  const trail = new InstancedMesh(new SphereGeometry(0.03, 10, 8), new MeshStandardMaterial({ color: "#6a61ff", roughness: 0.6 }), DOTS);
  trail.frustumCulled = false;
  world.add(nina.body, zeca.body, plane, trail);

  const seats = [
    { ...nina, side: -1, at: v(-2.5, 0.05, 0.25), hand: v(0, 0, 0) },
    { ...zeca, side: 1, at: v(2.5, 0.05, 0.25), hand: v(0, 0, 0) },
  ];
  let there: CatmullRomCurve3;
  let back: CatmullRomCurve3;
  let size = 1;
  const route = () => {
    const [a, b] = seats.map((s) => s.at.clone().add(v(-s.side * 0.8 * size, 0.1, 0.45)));
    there = new CatmullRomCurve3([a, v(-0.85, 1.05, 1), v(0.45, 0.5, 1.35), v(1.3, -0.25, 0.25), v(0.2, 0.35, -1), v(-1.35, 0.8, -0.2), v(-0.35, 1.16, 0.9), v(1, 0.85, 0.95), b], false, "centripetal");
    back = new CatmullRomCurve3([b, v(1.1, -0.75, 0.95), v(-0.35, -0.55, 1.4), v(-1.35, 0.3, 0.3), v(-0.3, 1.15, -1), v(1.3, 0.75, -0.35), v(0.6, -0.35, 1.2), v(-0.8, -0.8, 1), a], false, "centripetal");
  };
  route();

  const [spot, ahead, before, grip] = [v(0, 0, 0), v(0, 0, 0), v(0, 0, 0), v(0, 0, 0)];
  const up = v(0, 1, 0);
  const dot = new Matrix4();
  let cheer = -1;
  let paid = false;
  const wing = (s: (typeof seats)[number], to: Vector3) => to.set(-s.side * 0.86, 0.02, 0.38).applyMatrix4(s.body.matrix);

  return {
    resize(wide, tall) {
      const phone = wide < 768;
      camera.position.set(0, 0, 10);
      const fit = phone ? 2.12 : 3.75;
      const high = phone ? 1.95 : 1.78;
      camera.position.z = Math.max(fit / (Math.tan((16 * Math.PI) / 180) * (wide / tall)), high / Math.tan((16 * Math.PI) / 180));
      size = phone ? 0.68 : 1;
      seats[0].at.set(phone ? -1.17 : -2.55, phone ? 0.9 : 0.12, phone ? 0.75 : 0.25);
      seats[1].at.set(phone ? 1.17 : 2.55, phone ? -0.62 : 0.02, phone ? 0.75 : 0.25);
      seats.forEach((s) => s.body.scale.setScalar(size));
      cv.scale.setScalar(phone ? 0.92 : 1);
      seal.position.x = (phone ? -1 : 1) * (w / 2 - 0.12);
      sky.uniforms.uPhone.value = 1;
      route();
    },
    frame(now, dt, pointer) {
      const time = still ? 1.95 : now;
      const t = time % LOOP;
      sky.uniforms.uTime.value = time;
      if (!paid && renderer.domElement.dataset.mood === "paid") {
        paid = true;
        cheer = 0;
      }
      if (cheer >= 0) cheer += dt;
      if (cheer > 3 && !paid) cheer = -1;
      const joy = Math.max(0, cheer);
      dusk.value = paid ? (still ? 1 : smooth(joy / 1.3)) : 0;
      tones.forEach((c, i) => c.lerpColors(spectrum[i], greens[i], dusk.value));
      const turn = still ? 0 : smooth(joy / 1.15) * TAU;

      const out = (t - OUT[0]) / (OUT[1] - OUT[0]);
      const home = (t - HOME[0]) / (HOME[1] - HOME[0]);
      const flying = (out > 0 && out < 1) || (home > 0 && home < 1);
      const u = 1 - Math.pow(1 - Math.min(1, Math.max(0, out < 1 ? out : home)), 1.18);
      const path = out < 1 ? there : back;

      world.rotation.set(pointer.y * 0.06, pointer.x * 0.12, 0);
      cv.position.y = Math.sin((time * TAU) / LOOP * 2) * 0.05 + bump(joy, 0, 1.15) * 0.2;
      cv.rotation.set(Math.sin(time * 0.7) * 0.03, Math.sin(time * 0.55) * 0.13 + turn, -0.035 + Math.sin(time * 0.43) * 0.02);
      shade.scale.x = 0.25 + 0.75 * Math.abs(Math.cos(turn));
      [front, rear].forEach((g) => {
        const p = g.getAttribute("position") as BufferAttribute;
        for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * Math.sin(p.getX(i) * 2.1 + time * 1.3) + (g === front ? 0.004 : -0.004));
        p.needsUpdate = true;
        g.computeVertexNormals();
      });
      const stamped = still && paid ? 1 : pop((joy - 0.75) / 0.4);
      seal.visible = paid && stamped > 0.01;
      seal.scale.setScalar(Math.max(0.01, stamped));
      seal.rotation.z = -0.12;

      const seen = flying ? path.getPointAt(u, ahead) : ahead;
      seats.forEach((s, i) => {
        const [throws, catches] = i ? [HOME[0], OUT[1]] : [OUT[0], HOME[1]];
        const wind = bump(t, throws - 0.55, throws + 0.05);
        const swing = bump(t, throws - 0.08, throws + 0.6);
        const got = bump(t, catches - 0.12, Math.min(LOOP, catches + 0.55));
        const look = flying ? Math.max(-1, Math.min(1, (seen.x - s.at.x) / 3)) : -s.side * 0.6;
        const lift = flying ? Math.max(-1, Math.min(1, (seen.y - s.at.y) / 2)) : 0;
        const beat = time + i * 0.57;
        s.body.position.set(
          s.at.x + s.side * (wind * 0.14 - swing * 0.16) * size,
          s.at.y + (Math.sin(beat * 1.45) * 0.09 + got * 0.16 + bump(joy, 0.1 + i * 0.12, 1.2 + i * 0.12) * 0.42) * size,
          s.at.z + swing * 0.15,
        );
        const roll = still ? 0 : smooth((joy - 0.1 - i * 0.12) / 1.1) * TAU;
        s.body.rotation.set(-lift * 0.2 - 0.04 + swing * 0.16, look * 0.42 + s.side * (wind * 0.5 - swing * 0.42) - s.side * roll, s.side * (-0.07 + lift * 0.09 + wind * 0.2 - swing * 0.24) + Math.sin(beat * 0.9) * 0.04);
        const stretch = 1 + 0.06 * (swing - got);
        s.body.scale.set(size * (2 - stretch), size * stretch, size);
        s.body.updateMatrix();
        s.move(beat, 0.62 + 0.4 * Math.max(swing, got, joy > 0 && joy < 1.6 ? 1 : 0), Math.max(got * 0.75, bump((time + i * 1.7) % 3.6, 3.36, 3.56)));
        wing(s, s.hand);
      });

      const holder = out < 0 || home >= 1 ? seats[0] : seats[1];
      if (flying) {
        path.getPointAt(u, spot);
        path.getPointAt(Math.min(1, u + 0.012), ahead);
        path.getPointAt(Math.max(0, u - 0.012), before);
        const [from, to] = out < 1 ? seats : [seats[1], seats[0]];
        const leave = 1 - smooth(u / 0.1);
        const reach = smooth((u - 0.9) / 0.1);
        spot.lerp(from.hand, leave).lerp(to.hand, reach);
        plane.position.copy(spot);
        plane.up.copy(up);
        grip.copy(spot).add(ahead).sub(before);
        plane.lookAt(world.localToWorld(grip));
        const bank = Math.sin(u * TAU * 2) * 0.75 * (1 - leave) * (1 - reach);
        plane.rotateZ(bank);
      } else {
        plane.position.copy(holder.hand);
        grip.copy(holder.hand).add(v(-holder.side, 0.32 + Math.sin(time * 2) * 0.08, 0.25));
        plane.lookAt(world.localToWorld(grip));
      }
      const plump = size === 1 ? 0.62 : 0.52;
      plane.scale.setScalar(plump);

      for (let i = 0; i < DOTS; i++) {
        const k = u - 0.045 - i * 0.017;
        const on = flying && k > 0.05 && k < 0.95 ? (1 - i / DOTS) * smooth((1 - u) / 0.08) : 0;
        if (on) path.getPointAt(k, before);
        dot.makeScale(on, on, on).setPosition(before);
        trail.setMatrixAt(i, dot);
      }
      trail.instanceMatrix.needsUpdate = true;
    },
    tap() {
      if (cheer < 0) cheer = 0;
    },
  };
};
