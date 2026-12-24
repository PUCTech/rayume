import { Mesh, PlaneGeometry, ShaderMaterial } from "three";
import { ramp, spectrum } from "./stage";

const fragmentShader = `
varying vec2 p;
uniform float uTime, uPhone, uNight;
${ramp}
void main() {
  float t = uTime * .12;
  vec2 q = p + .16 * vec2(sin(p.y * 3.1 + t * 1.7), cos(p.x * 2.7 - t * 1.3));
  q += .09 * vec2(sin(q.y * 6.3 - t * 2.1), cos(q.x * 5.1 + t * 1.9));
  float fold = .5 + .5 * sin(q.x * 3.4 - q.y * 4.6 + t * 2.);
  float ribbon = exp(-pow((q.y - .3 - .34 * q.x + .1 * sin(q.x * 5. + t)) * 2.5, 2.));
  float body = mix(smoothstep(.12, .95, q.x), smoothstep(1., .3, q.y) * .8, uPhone);
  vec3 c = ramp(.06 + q.x * .72 + .2 * (1. - q.y) + .1 * fold);
  c = mix(c, vec3(1.), (.28 + .3 * fold) * (1. - .75 * uNight));
  float a = (.16 + .5 * ribbon + .16 * fold) * (.13 + .87 * body);
  a *= 1. - .5 * uNight;
  a *= smoothstep(1.02, .74, p.y);
  gl_FragColor = vec4(c * a, a);
}`;

export function makeSky() {
  const uniforms = { uTime: { value: 0 }, uPhone: { value: 0 }, uNight: { value: 0 }, uColors: { value: spectrum } };
  const mesh = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: "varying vec2 p; void main() { p = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = -2;
  // the white in it is for a white page: on a dark one it reads as fog
  mesh.onBeforeRender = () => void (uniforms.uNight.value = document.documentElement.dataset.theme === "dark" ? 1 : 0);
  return { mesh, uniforms };
}
