import { Color, DoubleSide, Group, Mesh, NoColorSpace, PlaneGeometry, ShaderMaterial, type Texture } from "three";
import { makeField } from "./field";
import { makeSky } from "./sky";
import { ramp, spectrum, templates, type Build } from "./stage";
import { companies, glyph } from "./tabs";

const vertexShader = `
uniform vec2 uSize, uAt; uniform float uLine, uRadius;
varying vec2 vUv; varying vec3 vN; varying float vS;
const vec2 D = vec2(-.751, -.66);
void main() {
  vUv = uv;
  vec2 p = (uv - .5) * uSize + uAt;
  float s = dot(p, D), q = s - uLine, z = 0.;
  vec3 n = vec3(0., 0., 1.);
  vS = s;
  if (q > 0.) {
    float a = q / uRadius, to;
    if (a < 3.14159) { to = uLine + uRadius * sin(a); z = uRadius * (1. - cos(a)); n = vec3(-sin(a) * D, cos(a)); }
    else { to = uLine - (q - 3.14159 * uRadius); z = 2. * uRadius; n = vec3(0., 0., -1.); }
    p += D * (to - s);
  }
  vN = n;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, z, 1.);
}`;
const fragmentShader = `
uniform sampler2D uPage; uniform float uReady, uAbove, uTime;
varying vec2 vUv; varying vec3 vN; varying float vS;
${ramp}
void main() {
  vec3 n = normalize(gl_FrontFacing ? vN : -vN);
  float light = clamp(dot(n, normalize(vec3(-.35, .5, .85))), 0., 1.);
  float edge = min(min(vUv.x, 1. - vUv.x) / fwidth(vUv.x), min(vUv.y, 1. - vUv.y) / fwidth(vUv.y));
  vec3 c;
  if (gl_FrontFacing) {
    c = mix(vec3(1.), texture2D(uPage, vUv).rgb, uReady) * mix(.8, 1.02, light);
    float q = vS - uAbove;
    if (q > 0.) c *= 1. - vec3(.24, .23, .17) * exp(-q * 3.4);
    c = mix(vec3(.8, .81, .84), c, smoothstep(.3, 1.4, edge));
  } else {
    float w = vUv.x * 1.15 - vUv.y * .35 + .12 + .06 * sin(vUv.y * 7. + uTime * .6);
    c = ramp(w);
    c = mix(c, vec3(1.), .5 * pow(light, 5.) + .1);
    c *= mix(.86, 1.06, light);
    c = mix(vec3(1.), c, smoothstep(.3, 1.6, edge));
  }
  gl_FragColor = vec4(min(c, 1.), 1.);
}`;

const tabShader = `
uniform sampler2D uPage; uniform float uReady, uOn; uniform vec3 uBrand; uniform vec2 uSize;
varying vec2 vUv; varying vec3 vN; varying float vS;
void main() {
  vec2 p = (vUv - .5) * uSize, half_ = uSize * .5;
  float r = p.x > 0. ? .1 : 0.;
  vec2 q = abs(p) - half_ + r;
  float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
  float ink = texture2D(uPage, vUv).a * uReady;
  vec3 c = mix(mix(vec3(1.), uBrand, .07 + .93 * uOn), mix(uBrand, vec3(1.), uOn), gl_FrontFacing ? ink : 0.);
  float line = smoothstep(-.012, -.004, d) * (1. - uOn);
  c = mix(c, mix(vec3(1.), uBrand, .3), line);
  c *= 1. - .14 * smoothstep(.3, .2, vUv.x) * (1. - uOn);
  gl_FragColor = vec4(c, smoothstep(.004, -.004, d));
}`;

const W = 3.2;
const TAB = [1.06, 0.36];
const FAR = 9;

export const peel: Build = ({ scene, camera, renderer, still, redraw, page }) => {
  const pile = new Group();
  const sky = makeSky();
  const waves = makeField({ clear: 1, focus: -3 });
  waves.points.position.z = -4.5;
  scene.add(sky.mesh, waves.points, pile);
  const time = { value: 0 };
  const shade = new Mesh(
    new PlaneGeometry(10, 11),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: "varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader:
        "varying vec2 p; float box(vec2 a, vec2 b) { vec2 q = abs(a) - b; return max(0., length(max(q, 0.)) + min(max(q.x, q.y), 0.)); } void main() { float near = box(p - vec2(-.25, .4), vec2(1.5, 2.)), far = box(p, vec2(1.3, 1.8)); gl_FragColor = vec4(.09, .06, .36, .2 * exp(-near * near * 26.) + .24 * exp(-far * far * 3.2)); }",
    }),
  );
  shade.position.set(0.25, -0.45, -0.35);
  pile.add(shade);

  const sheets = templates.map((name, i) => {
    const uniforms = {
      uPage: { value: null as Texture | null },
      uReady: { value: 0 },
      uSize: { value: [W, W * 1.295] },
      uAt: { value: [0, 0] },
      uLine: { value: FAR },
      uRadius: { value: 0.34 },
      uAbove: { value: FAR },
      uTime: time,
      uColors: { value: spectrum },
    };
    const tilt = [0, -0.035, 0.03, -0.05, 0.045, -0.02][i];
    const mesh = new Mesh(new PlaneGeometry(1, 1, 90, 116), new ShaderMaterial({ uniforms, vertexShader, fragmentShader, side: DoubleSide }));
    mesh.frustumCulled = false;
    pile.add(mesh);
    const tab = {
      ...uniforms,
      uPage: { value: null as Texture | null },
      uReady: { value: 0 },
      uSize: { value: TAB },
      uAt: { value: [W / 2 + TAB[0] / 2 - 0.22, 1.62 - i * 0.44] },
      uBrand: { value: new Color().setStyle(companies[i].brand, NoColorSpace) },
      uOn: { value: 0 },
    };
    page(name).then((t) => {
      uniforms.uPage.value = t;
      const { width, height } = t.image as HTMLImageElement;
      const tall = (W * height) / width;
      uniforms.uSize.value = [W, tall];
      mesh.position.y = (W * 1.295 - tall) / 2;
      tab.uAt.value[0] = W / 2 + TAB[0] / 2 - 0.22 - tilt * 2.2;
      tab.uAt.value[1] = 1.62 - i * 0.44 - mesh.position.y - tilt * 1.9;
      uniforms.uReady.value = 1;
      redraw();
    });
    const label = new Mesh(new PlaneGeometry(1, 1, 30, 14), new ShaderMaterial({ uniforms: tab, vertexShader, fragmentShader: tabShader, side: DoubleSide, transparent: true }));
    label.frustumCulled = false;
    label.position.z = -0.012;
    mesh.add(label);
    glyph(companies[i])
      .then((t) => {
        tab.uPage.value = t;
        tab.uReady.value = 1;
        redraw();
      })
      .catch(() => {});
    return { mesh, uniforms, tab, tilt };
  });

  const corner = 2.5;
  const rest = corner - 1.55;
  let order = sheets.map((_, i) => i);
  let line = still ? rest : corner;
  let going = 0;
  let wait = 0;
  const place = () =>
    order.forEach((n, k) => {
      const { mesh, uniforms, tab, tilt } = sheets[n];
      mesh.position.z = -k * 0.035;
      mesh.position.x += ((k ? tilt * 2.2 : 0) - mesh.position.x) * (still ? 1 : 0.12);
      mesh.rotation.z += ((k ? tilt : 0) - mesh.rotation.z) * (still ? 1 : 0.12);
      const on = k === (going ? 1 : 0) ? 1 : 0;
      tab.uOn.value += (on - tab.uOn.value) * (still ? 1 : 0.14);
      uniforms.uLine.value = k ? FAR : line;
      uniforms.uAbove.value = k === 1 ? line : k ? -FAR : FAR;
    });
  const next = () => {
    order = [...order.slice(1), order[0]];
    line = still ? rest : corner;
    going = 0;
    wait = 0;
  };

  return {
    resize(w, h) {
      const phone = w < 1024;
      camera.position.z = 9;
      const tall = 2 * Math.tan((16 * Math.PI) / 180) * 9;
      const half = (tall / 2) * (w / h);
      const part = phone ? (w < 768 ? 416 : 544) / h : 1;
      waves.uniforms.uUnit.value = ((h * renderer.getPixelRatio()) / tall) * 9 * part;
      waves.uniforms.uWide.value = Math.max(9, half * 4.6);
      waves.uniforms.uFloor.value = phone ? -(1 - part) * 4.2 - 2.2 * part : -3;
      waves.uniforms.uClear.value = phone ? 0 : 1;
      sky.uniforms.uPhone.value = phone ? 1 : 0;
      const size = phone ? Math.min(0.84 * part, (half * 1.86) / 4.1) : Math.min(0.94, half / 4.3);
      pile.scale.setScalar(size);
      pile.position.set(phone ? -0.38 * size : Math.min(2.3, half - 0.3 - 2.5 * size), phone ? (-(1 - part) * tall) / 2 + 0.1 * part : 0.05, 0);
    },
    frame(t, dt, pointer) {
      time.value = t;
      waves.uniforms.uTime.value = t + 4;
      sky.uniforms.uTime.value = t;
      if (!still) {
        wait += dt;
        if (going || wait > 3.2) {
          going += dt * (1.2 + going * 7);
          line -= dt * going * 2.2;
          if (line < -corner - 5.5) next();
        } else line += (rest - pointer.x * 0.28 + Math.sin(t * 0.9) * 0.07 - line) * Math.min(1, dt * 2.4);
      }
      place();
      pile.rotation.set(-0.3 + pointer.y * 0.1, -0.42 + pointer.x * 0.16, 0.13 + (still ? 0 : Math.sin(t * 0.4) * 0.012));
    },
    tap() {
      if (still) next();
      else if (!going) wait = 99;
    },
  };
};
