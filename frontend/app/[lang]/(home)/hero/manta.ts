import { BufferAttribute, BufferGeometry, CapsuleGeometry, Color, DoubleSide, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, RingGeometry, SphereGeometry, TorusGeometry, TubeGeometry, CatmullRomCurve3, Vector3, type Material } from "three";

const top = (x: number) => -0.27 + 0.87 * Math.pow(Math.max(0, 1 - x * x), 0.75);
const bottom = (x: number) => -0.17 - 0.46 * Math.exp(-Math.pow(Math.abs(x) / 0.4, 3)) - 0.11 * x ** 4;
const thick = (x: number) => (0.07 + 0.27 * Math.exp(-((x / 0.42) ** 2))) * Math.pow(Math.max(0, 1 - x * x), 0.4);
const depth = (x: number, y: number) => {
  const [a, b] = [top(x), bottom(x)];
  const s = (y - (a + b) / 2) / Math.max(0.001, (a - b) / 2);
  return thick(x) * Math.sqrt(Math.max(0, 1 - s * s));
};

function hull() {
  const [across, round] = [72, 32];
  const at = new Float32Array((across + 1) * round * 3);
  const faces: number[] = [];
  for (let i = 0; i <= across; i++) {
    const x = Math.sin((i / across - 0.5) * Math.PI);
    const [a, b, t] = [top(x), bottom(x), thick(x)];
    for (let j = 0; j < round; j++) {
      const q = (j / round) * Math.PI * 2;
      at.set([x, (a + b) / 2 + Math.max(0, (a - b) / 2) * Math.cos(q), t * Math.sin(q)], (i * round + j) * 3);
      if (i === across) continue;
      const [p, n] = [i * round + j, i * round + ((j + 1) % round)];
      faces.push(p, n, p + round, n, n + round, p + round);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(at, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g;
}

function lay(g: BufferGeometry, over: number, side = 1) {
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) p.setZ(i, side * (depth(p.getX(i), p.getY(i)) + over));
  g.computeVertexNormals();
  return g;
}

type Look = { skin: string; deep: string; wears: "glasses" | "band" };

export function makeManta({ skin, deep, wears }: Look) {
  const body = new Group();
  const flat = (color: string, roughness = 0.7) => new MeshStandardMaterial({ color, roughness, side: DoubleSide });
  const coat = new MeshPhysicalMaterial({ color: skin, roughness: 0.82, sheen: 0.7, sheenRoughness: 0.5, sheenColor: new Color("#ffffff") });
  const add = (g: BufferGeometry, m: Material, x = 0, y = 0, z = 0, to: Group = body) => {
    const mesh = new Mesh(g, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    to.add(mesh);
    return mesh;
  };

  const soft: { g: BufferGeometry; rest: Float32Array }[] = [];
  const bend = (g: BufferGeometry) => soft.push({ g, rest: Float32Array.from(g.getAttribute("position").array) });
  const shell = hull();
  bend(shell);
  add(shell, coat);

  const spine = new CatmullRomCurve3([new Vector3(0, -0.55, 0), new Vector3(0.05, -0.8, 0), new Vector3(-0.05, -1.08, 0), new Vector3(0.05, -1.36, 0)]);
  const tail = new TubeGeometry(spine, 28, 0.036, 10);
  bend(tail);
  add(tail, coat);
  const tip = add(new SphereGeometry(0.036, 12, 10), coat);

  for (const side of [-1, 1]) {
    const horn = add(new CapsuleGeometry(0.06, 0.15, 6, 14), coat, side * 0.215, 0.6, 0.02);
    horn.rotation.z = -side * 0.14;
    const cheek = new RingGeometry(0, 0.075, 24, 4);
    cheek.scale(1.15, 0.8, 1).translate(side * 0.31, 0.15, 0);
    add(lay(cheek, 0.016), flat("#ff8f9c")).castShadow = false;
  }

  const patch = new RingGeometry(0, 0.33, 56, 12);
  patch.translate(0, -0.25, 0);
  add(lay(patch, 0.014), flat("#fff6ea", 0.9)).castShadow = false;
  const thread = flat(deep);
  const stitch = new CapsuleGeometry(0.011, 0.028, 3, 8);
  for (let i = 0; i < 30; i++) {
    const q = (i / 30) * Math.PI * 2;
    const [x, y] = [0.335 * Math.cos(q), -0.25 + 0.335 * Math.sin(q)];
    const mark = add(stitch, thread, x, y, depth(x, y) + 0.014);
    mark.rotation.z = q + Math.PI / 2;
    mark.castShadow = false;
  }

  const eyes = new Group();
  eyes.position.set(0, 0.32, 0);
  body.add(eyes);
  const black = flat("#15141d", 0.25);
  const white = new MeshStandardMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 0.6 });
  for (const side of [-1, 1]) {
    const [x, z] = [side * 0.19, depth(0.19, 0.32)];
    add(new SphereGeometry(1, 28, 20), black, x, 0, z, eyes).scale.set(0.078, 0.1, 0.045);
    add(new SphereGeometry(0.026, 12, 10), white, x + 0.022, 0.034, z + 0.036, eyes);
    add(new SphereGeometry(0.013, 10, 8), white, x - 0.022, -0.028, z + 0.038, eyes);
  }
  const mouth = add(new TorusGeometry(0.058, 0.015, 10, 24, Math.PI * 0.86), black, 0, 0.185, depth(0, 0.15) + 0.008);
  mouth.rotation.z = Math.PI * 1.07;

  if (wears === "glasses") {
    const frame = flat("#4a4763", 0.35);
    const z = depth(0.19, 0.32) + 0.055;
    for (const side of [-1, 1]) {
      add(new TorusGeometry(0.145, 0.021, 12, 40), frame, side * 0.19, 0.32, z).rotation.y = side * 0.16;
      const arm = add(new CapsuleGeometry(0.016, 0.16, 4, 10), frame, side * 0.37, 0.34, z - 0.07);
      arm.rotation.set(Math.PI / 2, 0, side * 0.5);
    }
    add(new CapsuleGeometry(0.018, 0.05, 4, 10), frame, 0, 0.345, z + 0.02).rotation.z = Math.PI / 2;
  } else {
    const cloth = flat("#fffdf8", 0.9);
    for (const side of [1, -1]) {
      const band = new PlaneGeometry(1.24, 0.125, 48, 4);
      const p = band.getAttribute("position");
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.485 - 0.72 * p.getX(i) ** 2);
      lay(band, 0.016, side);
      bend(band);
      add(band, cloth).castShadow = false;
    }
    for (const side of [-1, 1]) add(new CapsuleGeometry(0.017, 0.1, 4, 10), black, side * 0.19, 0.465, depth(0.19, 0.45) + 0.03).rotation.z = side * 0.52 + Math.PI / 2;
    for (const [turn, long] of [[0.35, 0.3], [-0.25, 0.24]]) {
      const end = new SphereGeometry(1, 16, 10);
      end.scale(long / 2, 0.04, 0.014).translate(long / 2, 0, 0);
      const knot = add(end, cloth, 0.6, 0.235, 0.02);
      knot.rotation.z = turn;
    }
  }

  const move = (time: number, flap: number, blink: number) => {
    soft.forEach(({ g, rest }) => {
      const p = g.getAttribute("position") as BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const [x, y, z] = [rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]];
        if (g === tail) {
          const k = Math.max(0, (-0.55 - y) / 0.81);
          p.setXYZ(i, x + Math.sin(time * 3.1 - k * 3.2) * 0.13 * k, y, z + Math.cos(time * 2.3 - k * 2.4) * 0.1 * k);
          continue;
        }
        const d = Math.max(0, Math.abs(x) - 0.3) / 0.7;
        const beat = Math.sin(time * 5.2 - d * 1.15) * flap;
        const k = d ** 1.45;
        p.setXYZ(i, x * (1 - 0.09 * k * Math.abs(beat)), y + 0.3 * k * beat, z + 0.34 * k * (Math.cos(time * 5.2 - d * 1.15) * flap + 0.35));
      }
      p.needsUpdate = true;
      g.computeVertexNormals();
    });
    tip.position.set(0.05 + Math.sin(time * 3.1 - 3.2) * 0.13, -1.36, Math.cos(time * 2.3 - 2.4) * 0.1);
    eyes.scale.y = 1 - 0.9 * blink;
  };
  return { body, move };
}
