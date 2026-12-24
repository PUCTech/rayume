import { makeField } from "./field";
import { makeSky } from "./sky";
import type { Build } from "./stage";

const tan = Math.tan((16 * Math.PI) / 180);

const build =
  (wide: boolean, dots = true): Build =>
  ({ scene, camera, renderer }) => {
    const sky = makeSky();
    const waves = makeField({ clear: wide ? 0.6 : 1, focus: -2.5 });
    waves.points.position.z = -3;
    scene.add(sky.mesh);
    if (dots) scene.add(waves.points);
    return {
      resize(w, h) {
        camera.position.set(0, 0.6, 8);
        sky.uniforms.uPhone.value = wide || w < 768 ? 1 : 0;
        waves.uniforms.uFloor.value = -2.2;
        waves.uniforms.uWide.value = Math.max(9, tan * 11 * (w / h) * 3);
        waves.uniforms.uUnit.value = (h * renderer.getPixelRatio()) / (2 * tan);
      },
      frame(t) {
        sky.uniforms.uTime.value = t;
        waves.uniforms.uTime.value = t + 4;
      },
    };
  };

export const sky = build(false);
export const skyWide = build(true);
export const skyPlain = build(false, false);
