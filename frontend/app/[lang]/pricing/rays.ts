import { Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderer } from "three";
import { LIGHT, SCENE, SHADE, animate, drop, rays, rgb, sew } from "../plush";

// Six plush manta rays, one per month, in a sewn world (plush.ts). World units are CSS pixels, so a ray lines up with
// its month's label. Nothing here carries information: the canvas is aria-hidden and the radios work without it.

// a pale meadow, and the same meadow at dusk
type Three = [string, string, string];
const day: Record<"sky" | "back" | "mid" | "cloud" | "orb" | "near", Three> = {
  sky: ["#b5d4fa", "#d3e4f8", "#fdf0df"],
  back: ["#a9d3b2", "#c9e6c9", "#e8f4df"],
  mid: ["#86bd95", "#aed8b1", "#d5ecce"],
  cloud: ["#c3d6ee", "#f8faff", "#ffffff"],
  orb: ["#ffb84d", "#ffd98a", "#fff3d2"],
  near: ["#fffaf0", "#f8f2e6", "#f4f0ea"],
};
const night: typeof day = {
  sky: ["#12183a", "#33305f", "#9a6585"],
  back: ["#203845", "#35595d", "#5f8b80"],
  mid: ["#152a33", "#234449", "#43706a"],
  cloud: ["#3b3560", "#64568a", "#a78cb0"],
  orb: ["#d9b871", "#ffecc0", "#ffffff"],
  near: ["#4a4a58", "#2b2a30", "#171615"],
};

export type Stage = {
  // the middle of each month, and the top of the near hill, in CSS pixels from the canvas's top left
  at: number[];
  ground: number;
  // half a ray's wingspan
  small: number;
  big: number;
};
type Colors = { dark: boolean; ground: string };
export type Rays = { set(o: { months: number; over: number }): void; resize(s: Stage, c: Colors): void; point(x: number, y: number, on: boolean): void; run(on: boolean): void; destroy(): void };

export function mount(canvas: HTMLCanvasElement, stage: Stage, colors: Colors, still: boolean, onLost: () => void): Rays {
  let s = stage;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "low-power" });
  renderer.setPixelRatio(1);
  const scene = new Scene();
  const camera = new OrthographicCamera(0, 1, 1, 0, 0.1, 2000);
  camera.position.z = 1000;

  const world = colors.dark ? night : day;
  const cloth = (c: string[]) => ({ value: c.map(rgb) });
  const land = {
    size: { value: new Vector2() }, lean: { value: new Vector2() }, cell: { value: 2 }, crest: { value: 0 }, time: { value: 0 }, dark: { value: colors.dark ? 1 : 0 }, light: { value: LIGHT },
    sky: cloth(world.sky), back: cloth(world.back), mid: cloth(world.mid), cloud: cloth(world.cloud), orb: cloth(world.orb),
    near: { value: [...world.near.slice(0, 2), colors.ground].map(rgb) },
  };
  const sheet = (order: number, body: string) => {
    const m = new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: land, vertexShader: "void main() { gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: `${SHADE}${SCENE} void main() { vec2 p = gl_FragCoord.xy * cell; ${body} }` }),
    );
    m.frustumCulled = false;
    m.renderOrder = order;
    scene.add(m);
  };
  sheet(-1, /* glsl */ `
    float wide = step(700., size.x), far = min(1., size.x / 1440.);
    vec3 col = dots(sky, smoothstep(size.y * .94, crest + 40., p.y), 16.);
    if (dark > .5) {
      // stars, kept away from the words
      vec2 g = floor(p / 5.); float h = hash(g);
      if (h > .9965 && p.y > crest + 60. && abs(p.x / size.x - .5) > mix(.475, .27, wide) && length(fract(p / 5.) - .5) < .42) col = mix(col, vec3(1., .97, .88), .55 + .45 * sin(time * 1.6 + h * 9000.));
    }
    // a short screen has no sky left beside the words: no clouds, and the sun stands clear of them
    float roomy = step(400., size.y - crest);
    // the sun or the moon, with a glow
    vec2 o = vec2(size.x * mix(.84, mix(.955, .86, roomy), wide), crest + mix(110., 190., wide)) + lean * 5.;
    float r = mix(20., 40., wide), d;
    float halo = smoothstep(r * 4., r * .8, length(p - o));
    col = mix(col, orb[1], floor(halo * halo * 9. + bayer(gl_FragCoord.xy)) / 9. * .3);
    float s = ball(p, o, vec2(r), d);
    if (s >= 0.) {
      if (dark > .5 && min(length(p - o - r * vec2(-.3, .25)) - r * .2, length(p - o - r * vec2(.32, -.2)) - r * .27) < 0.) s -= .2;
      col = dots(orb, s, 8.);
    }
    if (wide * roomy > .5) {
      cotton(col, p, vec2(size.x * .13 + sin(time * .09) * 22., crest + 165.) + lean * 9., 1.);
      cotton(col, p, vec2(size.x * .9 + sin(time * .07 + 2.) * 22., crest + 115.) + lean * 13., .82);
    }
    vec2 u = vec2(size.x, 1.);
    hill(col, back, p, vec2(.1, crest - 50.) * u + lean * 4., vec2(.27 * size.x + 60., 175. * mix(.75, 1., far)));
    hill(col, back, p, vec2(.62, crest - 90.) * u + lean * 4., vec2(.24 * size.x + 60., 150.));
    hill(col, back, p, vec2(.95, crest - 40.) * u + lean * 4., vec2(.2 * size.x + 60., 170. * mix(.75, 1., far)));
    hill(col, mid, p, vec2(.33, crest - 80.) * u + lean * 8., vec2(.27 * size.x + 40., 138.));
    hill(col, mid, p, vec2(-.02, crest - 70.) * u + lean * 8., vec2(.2 * size.x + 40., 128.));
    hill(col, mid, p, vec2(.8, crest - 80.) * u + lean * 8., vec2(.3 * size.x + 40., 150.));
    gl_FragColor = vec4(col, 1.);`);
  // the hill in front of the ones asleep; it ends in the ground the plans stand on
  sheet(9, /* glsl */ `
    float c = p.x / size.x - .5, h = crest - c * c * min(size.x * .11, 150.) - p.y;
    if (h < 0.) discard;
    float s = h / (crest * .8) + pile(p) * .6 * smoothstep(crest * .7, 0., h);
    if (abs(h - 11.) < 1.3 && fract(p.x / 15.) > .42) s = -1.;
    vec3 seam = dark > .5 ? cloud[2] : mid[1];
    gl_FragColor = vec4(h > crest * .8 ? near[2] : s < -.5 ? seam : dots(near, s, 14.), 1.);`);

  const cast = Object.values(rays).map((ray, i) => {
    const c = sew(ray);
    scene.add(c.root);
    // awake, picked and peek ease between 0 and 1; roll is the somersault of being picked
    return Object.assign(c, { i, awake: 0, picked: 0, peek: 0 });
  });

  let want = { months: 3, over: 0 };
  let first = true;
  const hand = new Vector2();
  let present = false;
  let clock = 2;

  function tick(dt: number, jump = false) {
    clock += dt;
    land.time.value = clock;
    // the hills and clouds lean a little against the pointer, the near ones more
    const side = present && !still ? new Vector2(0.5 - hand.x / land.size.value.x, 0.5 - hand.y / land.size.value.y) : new Vector2();
    land.lean.value.lerp(side, Math.min(1, dt * 3));
    const ease = (from: number, to: number, speed: number) => (jump ? to : from + (to - from) * Math.min(1, dt * speed));
    for (const c of cast) {
      const n = c.i + 1;
      c.awake = ease(c.awake, n <= want.months ? 1 : 0, 5 - c.i * 0.3);
      c.picked = ease(c.picked, n === want.months ? 1 : 0, 6);
      c.peek = ease(c.peek, n === want.over && n > want.months ? 1 : 0, 9);

      const size = s.small + (s.big - s.small) * c.picked;
      const wide = s.big * 1.3 + 4;
      const x = s.at[c.i] + (Math.max(wide, Math.min(land.size.value.x - wide, s.at[c.i])) - s.at[c.i]) * c.picked;
      const off = x / land.size.value.x - 0.5;
      const ground = land.crest.value - off * off * Math.min(land.size.value.x * 0.11, 150);
      const bob = Math.sin(clock * (1 + c.flap * 0.14) + c.i * 1.3) * c.bob * 0.07 * size;
      const asleep = ground - size * (0.02 - c.peek * 0.3) + Math.sin(clock * 1.4 + c.i) * size * 0.02;
      const afloat = ground + size * (1.12 + 0.2 * Math.sin(c.i * 2.4 + 1) + c.picked * 0.42) + bob;
      c.root.position.set(x, asleep + (afloat - asleep) * c.awake, c.picked > 0.5 ? 300 : c.i * 8);
      c.root.scale.setScalar(size);

      // it looks at the pointer, or wanders
      const to: [number, number] = present ? [hand.x - x, hand.y - c.root.position.y] : [Math.sin(clock * 0.6 + c.i * 2) * 60, Math.cos(clock * 0.45 + c.i) * 40];
      animate(c, clock, dt, { to, beat: c.i, awake: c.awake, peek: c.peek, picked: c.picked, still });
    }
  }
  const draw = () => renderer.render(scene, camera);

  const place = (next: Stage, c: Colors) => {
    s = next;
    const host = canvas.parentElement!;
    // at most 1.5 CSS pixels a cell, and always whole device pixels, so every cell is the same size on screen
    const cell = Math.max(1, Math.floor(devicePixelRatio * 1.5)) / devicePixelRatio;
    const [cols, rows] = [host.clientWidth, host.clientHeight].map((n) => Math.ceil(n / cell));
    if (!cols || !rows) return;
    Object.assign(canvas.style, { width: `${cols * cell}px`, height: `${rows * cell}px` });
    renderer.setSize(cols, rows, false);
    land.cell.value = cell;
    land.size.value.set(cols * cell, rows * cell);
    land.crest.value = rows * cell - s.ground;
    Object.assign(camera, { right: cols * cell, top: rows * cell });
    camera.updateProjectionMatrix();
    land.near.value[2] = rgb(c.ground);
  };

  let [frame, last] = [0, 0];
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    tick(Math.min(0.04, (now - last) / 1000 || 0.016));
    last = now;
    draw();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  place(stage, colors);
  return {
    set(o) {
      if (!first && o.months !== want.months) cast[o.months - 1].roll = 1;
      want = o;
      if (first || still) {
        tick(0, true);
        draw();
      }
      first = false;
    },
    resize(next, c) {
      place(next, c);
      tick(0, still);
      draw();
    },
    point(x, y, on) {
      present = on;
      hand.set(x, land.size.value.y - y);
    },
    run(on) {
      cancelAnimationFrame(frame);
      last = 0;
      if (on && !still) frame = requestAnimationFrame(loop);
    },
    destroy() {
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", onLost);
      drop(scene);
      renderer.dispose();
    },
  };
}
