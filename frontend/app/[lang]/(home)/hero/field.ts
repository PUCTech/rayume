import { BufferAttribute, BufferGeometry, Points, ShaderMaterial } from "three";
import { ramp, spectrum, type Build } from "./stage";

const vertexShader = `
attribute vec2 cell;
uniform float uTime, uUnit, uWide, uFloor, uFocus, uClear, uAlpha, uGlow;
varying vec3 vC; varying float vA; varying float vSoft;
${ramp}
void main() {
  float x = (cell.x - .5) * uWide, z = 2. - cell.y * 11.;
  float a = sin(x * .5 + uTime * .22 + z * .35), b = sin(x * .95 - uTime * .17 - z * .6), c = sin(z * .9 + uTime * .2);
  vec3 p = vec3(x, uFloor + a * .46 + b * .24 + c * .2 - z * .12, z);
  vec4 view = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * view;
  float off = abs(z - uFocus);
  vSoft = clamp(off * .3, 0., 1.);
  float seed = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5);
  float glint = smoothstep(.965, 1., seed) * (.5 + .5 * sin(uTime * 1.6 + seed * 900.));
  float crest = smoothstep(.8, 1., sin(x * .55 - uTime * .7 + z * .4));
  float size = .046 + .24 * vSoft * vSoft + .018 * (a + b) + .045 * glint + .022 * crest;
  gl_PointSize = max(1., uUnit * size / gl_Position.w);
  vC = mix(ramp(cell.x * 1.05 + a * .1 - .03), vec3(1.), .25 * crest * uGlow);
  float sx = gl_Position.x / gl_Position.w;
  float clear = mix(1., (.22 + .78 * smoothstep(-.75, .1, sx)), uClear);
  float edge = smoothstep(0., .14, cell.y) * smoothstep(1., .72, cell.y);
  vA = uAlpha * clear * edge * mix(.85, .2, vSoft) * (.62 + .38 * a) * (1. + .5 * glint + .35 * crest);
}`;
const fragmentShader = `
varying vec3 vC; varying float vA; varying float vSoft;
void main() {
  float d = length(gl_PointCoord - .5) * 2.;
  gl_FragColor = vec4(vC, vA * smoothstep(1., mix(.72, .0, vSoft), d));
}`;

export function makeField({ clear = 0, alpha = 1, focus = -1.5, glow = 0 } = {}) {
  const [cols, rows] = innerWidth < 768 ? [70, 46] : [156, 60];
  const cell = new Float32Array(cols * rows * 2);
  for (let i = 0; i < cols * rows; i++) {
    const row = Math.floor(i / cols);
    cell.set([((i % cols) + (row % 2) / 2) / (cols - 0.5), row / (rows - 1)], i * 2);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(cols * rows * 3), 3));
  geometry.setAttribute("cell", new BufferAttribute(cell, 2));
  const uniforms = {
    uTime: { value: 4 },
    uUnit: { value: 1 },
    uWide: { value: 20 },
    uFloor: { value: -2 },
    uFocus: { value: focus },
    uClear: { value: clear },
    uAlpha: { value: alpha },
    uGlow: { value: glow },
    uColors: { value: spectrum },
  };
  const points = new Points(geometry, new ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false }));
  points.frustumCulled = false;
  points.renderOrder = -1;
  return { points, uniforms };
}

const tan = Math.tan((16 * Math.PI) / 180);

export const field: Build = ({ scene, camera, renderer }) => {
  const { points, uniforms } = makeField({ alpha: 0.8 });
  scene.add(points);
  return {
    resize(w, h) {
      camera.position.set(0, 0.9, 8);
      uniforms.uFloor.value = -1.3;
      uniforms.uWide.value = Math.max(8, tan * 8 * (w / h) * 3.4);
      uniforms.uUnit.value = (h * renderer.getPixelRatio()) / (2 * tan);
    },
    frame(t) {
      uniforms.uTime.value = t + 4;
    },
  };
};
