import { DoubleSide, Group, Mesh, PlaneGeometry, ShaderMaterial, type Texture } from "three";
import { ramp, spectrum, templates, type Build } from "./stage";

const N = 18;
const R = 4.3;
const W = 1.36;

const vertexShader = `
uniform vec2 uSize; uniform float uAngle, uLift;
varying vec2 vUv; varying float vFace; varying float vY;
void main() {
  vUv = uv;
  float a = uAngle + (uv.x - .5) * uSize.x / ${R.toFixed(1)};
  float y = (uv.y) * uSize.y + uLift;
  vec4 w = modelMatrix * vec4(sin(a) * ${R.toFixed(1)}, y, cos(a) * ${R.toFixed(1)}, 1.);
  vFace = normalize((modelMatrix * vec4(sin(a), 0., cos(a), 0.)).xyz).z;
  vY = uv.y;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const fragmentShader = `
uniform sampler2D uPage; uniform float uReady, uMirror, uHue;
varying vec2 vUv; varying float vFace; varying float vY;
${ramp}
void main() {
  float edge = min(min(vUv.x, 1. - vUv.x) / fwidth(vUv.x), min(vUv.y, 1. - vUv.y) / fwidth(vUv.y));
  vec3 c;
  if (vFace > 0.) {
    c = mix(vec3(1.), texture2D(uPage, vUv).rgb, uReady) * mix(.3, 1., smoothstep(0., .85, vFace));
    c = mix(ramp(uHue), c, mix(.55, 1., smoothstep(0., .5, vFace)));
  } else {
    c = ramp(uHue + (vUv.y - .5) * .3);
    c = mix(c, vec3(1.), .32 * pow(vUv.y, 2.)) * mix(.95, .62, smoothstep(0., 1., -vFace));
    c = mix(mix(c, vec3(1.), .55), c, smoothstep(.4, 1.6, edge));
  }
  gl_FragColor = vec4(c, uMirror > .5 ? .26 * pow(1. - vY, 2.2) : 1.);
}`;

export const ring: Build = ({ scene, camera, still, redraw, page }) => {
  const wheel = new Group();
  scene.add(wheel);
  const geometry = new PlaneGeometry(1, 1, 14, 1);
  const pages = templates.map((name) => ({ name, map: { value: null as Texture | null }, on: { value: 0 }, size: { value: [W, W * 1.295] } }));
  const turn = { value: 0 };
  const cards = Array.from({ length: N }, (_, i) => {
    const p = pages[i % pages.length];
    const shared = { uPage: p.map, uReady: p.on, uSize: p.size, uAngle: { value: 0 }, uLift: { value: 0.06 }, uHue: { value: 0 }, uColors: { value: spectrum } };
    for (const mirror of [0, 1]) {
      const m = new Mesh(geometry, new ShaderMaterial({ uniforms: { ...shared, uMirror: { value: mirror } }, vertexShader, fragmentShader, side: DoubleSide, transparent: !!mirror, depthWrite: !mirror }));
      m.frustumCulled = false;
      if (mirror) m.scale.y = -1;
      m.renderOrder = mirror;
      wheel.add(m);
    }
    return shared;
  });
  pages.forEach((p) =>
    page(p.name).then((t) => {
      p.map.value = t;
      p.on.value = 1;
      redraw();
    }),
  );
  let speed = 0.12;
  const set = (t: number) =>
    cards.forEach((c, i) => {
      const a = (i / N) * Math.PI * 2 + turn.value;
      c.uAngle.value = a;
      c.uHue.value = 0.5 + 0.5 * Math.sin(a);
      c.uLift.value = 0.1 + (still ? 0 : Math.sin(t * 0.9 + i * 1.3) * 0.045);
    });
  return {
    resize(w, h) {
      const wide = w / h;
      const z = Math.max(9.6, 15.5 / Math.max(1.02, wide * 0.72));
      camera.position.set(0, z * 0.24, z);
      camera.lookAt(0, 0.62, 0);
    },
    frame(t, dt, pointer) {
      if (!still) {
        speed += (0.12 - speed) * Math.min(1, dt * 1.1);
        turn.value += speed * dt;
      }
      set(t);
      wheel.rotation.set(0.02 + pointer.y * 0.04, pointer.x * 0.12, -0.05);
    },
    drag(dx) {
      turn.value += dx * 0.004;
      if (!still) speed = Math.max(-2.5, Math.min(2.5, speed * 0.7 + dx * 0.09));
    },
  };
};
