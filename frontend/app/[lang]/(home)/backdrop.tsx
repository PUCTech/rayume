"use client";

// WebGL drawn on the CPU (SwiftShader, llvmpipe: no graphics card, as on CI runners and some old laptops) can't keep
// a scene moving without starving the page, so it holds the reduced-motion still frame there
let software: boolean | undefined;
export const softwareGL = () => {
  if (software === undefined) {
    try {
      const gl = document.createElement("canvas").getContext("webgl");
      const info = gl?.getExtension("WEBGL_debug_renderer_info");
      software = !!info && /swiftshader|llvmpipe|softpipe|software/i.test(String(gl!.getParameter(info.UNMASKED_RENDERER_WEBGL)));
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      software = false;
    }
  }
  return software;
};
