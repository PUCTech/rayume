"use client";

import { useEffect, useRef } from "react";
import { reducedMotion } from "@/lib/motion";

// The deep water behind /connect: one full-screen fragment shader, so it's a real 3D space seen from a still camera,
// at the cost of one draw call per frame. Looking up you see the
// surface from below: a bright Snell's window to the sky, mirrored water past it. Light shafts are marched through
// the volume, the floor carries caustics and a shark cruises very slowly through the haze. Monochrome ultramarine from the accent tokens. No WebGL: the page's bg-accent shows instead.

const FRAG = `
precision highp float;
uniform vec2 R;
uniform float T;
// the accent tokens (light mode: the ocean keeps them in dark mode too, see globals.css)
const vec3 TEXT = vec3(0.094, 0.043, 0.918);
const vec3 DEEP = vec3(0.153, 0.106, 0.957);
const vec3 ACC = vec3(0.263, 0.220, 0.961);
const float SURF = 5.0;
const float FLOOR = -3.6;
const float MANTA_Y = 3.6;
const vec3 SUN = vec3(0.32, 0.88, -0.36); // towards the sun, normalised below

float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.0), f.x), f.y);
}

// tileable water caustic (period 1)
float caustic(vec2 uv, float t) {
  vec2 p = mod(uv * 6.2831, 6.2831) - 250.0;
  vec2 i = p;
  float c = 1.0;
  for (int n = 0; n < 4; n++) {
    float tt = t * (1.0 - 3.5 / float(n + 1));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / 0.005), p.y / (cos(i.y + tt) / 0.005)));
  }
  c = 1.17 - pow(c / 4.0, 1.4);
  return pow(abs(c), 8.0);
}

// the open water a ray fades into: lit from above, dark below
vec3 water(vec3 rd) {
  float y = rd.y;
  vec3 c = mix(DEEP * 0.9, ACC * 1.15, smoothstep(-0.1, 0.6, y));
  return mix(c, TEXT * 0.32, smoothstep(0.0, -0.7, y));
}

float wave(vec2 p) {
  return noise(p * 0.35 + vec2(T * 0.08, T * 0.05)) * 0.7 + noise(p * 0.9 - vec2(T * 0.11, -T * 0.07)) * 0.3;
}

// light shafts: where the point's line to the sun meets the surface, how open the light is there
float shaft(vec3 p) {
  vec3 s = normalize(SUN);
  vec2 q = p.xz + s.xz * (SURF - p.y) / s.y;
  float a = noise(q * 0.22 + vec2(T * 0.025, 0.0));
  float b = noise(q * 0.55 - vec2(0.0, T * 0.035));
  // a hard-edged beam where both layers open up, capped at 1 so many beams never burn to white
  return min(pow(a * b * 1.9, 5.0), 2.0);
}

// a manta's belly seen from below: its outline in its own plane (u across the span, v towards the head), wings
// beating by folding the span and sweeping the tips
float manta(vec2 q, float beat) {
  float S = 3.2 * (1.0 - 0.16 * (0.5 + 0.5 * sin(beat)));
  float a = abs(q.x) / S;
  if (a > 1.0) return 0.0;
  float sweep = -(0.55 + 0.25 * sin(beat - 1.2)) * a * a;
  float lead = 0.95 * (1.0 - pow(a, 1.5)) + sweep;
  float trail = -0.7 * (1.0 - pow(a, 0.8)) + sweep;
  float body = smoothstep(0.05, 0.0, max(q.y - lead, trail - q.y));
  // cephalic fins at the head
  float fins = smoothstep(0.05, 0.0, length((vec2(abs(q.x), q.y) - vec2(0.42, 1.02)) * vec2(1.0, 0.55)) - 0.13);
  // the long thin tail
  float tail = step(abs(q.x), 0.035 * (1.0 + q.y / 3.4)) * step(-3.4, q.y) * step(q.y, -0.4);
  return max(max(body, fins), tail);
}

// signed distance to a triangle (Inigo Quilez)
float tri(vec2 p, vec2 a, vec2 b, vec2 c) {
  vec2 e0 = b - a, e1 = c - b, e2 = a - c;
  vec2 v0 = p - a, v1 = p - b, v2 = p - c;
  vec2 pq0 = v0 - e0 * clamp(dot(v0, e0) / dot(e0, e0), 0.0, 1.0);
  vec2 pq1 = v1 - e1 * clamp(dot(v1, e1) / dot(e1, e1), 0.0, 1.0);
  vec2 pq2 = v2 - e2 * clamp(dot(v2, e2) / dot(e2, e2), 0.0, 1.0);
  float s = sign(e0.x * e2.y - e0.y * e2.x);
  vec2 d = min(min(vec2(dot(pq0, pq0), s * (v0.x * e0.y - v0.y * e0.x)),
                   vec2(dot(pq1, pq1), s * (v1.x * e1.y - v1.y * e1.x))),
                   vec2(dot(pq2, pq2), s * (v2.x * e2.y - v2.y * e2.x)));
  return -sqrt(d.x) * sign(d.y);
}

// a shark in profile, length 1, nose towards +x: a tapered body, dorsal and pectoral fins, and a tail whose lobes
// narrow and widen as it sweeps side to side (seen edge-on from here)
float shark(vec2 q, float beat) {
  q.y -= 0.012 * sin(beat - q.x * 5.0) * (0.55 - q.x);
  float s = clamp((q.x + 0.46) / 0.96, 0.0, 1.0);
  float th = 0.085 * pow(sin(3.1416 * pow(s, 0.72)), 0.8);
  float cy = -0.012 * s * s;
  float d = (q.x < -0.46 || q.x > 0.5) ? 1.0 : (q.y > cy ? q.y - cy - th : cy - q.y - th * 0.82);
  float sw = 0.55 + 0.45 * abs(cos(beat));
  d = min(d, tri(q, vec2(0.13, 0.05), vec2(-0.03, 0.06), vec2(-0.06, 0.22)));
  d = min(d, tri(q, vec2(0.25, -0.05), vec2(0.15, -0.06), vec2(0.06, -0.19)));
  d = min(d, tri(q, vec2(-0.40, 0.012), vec2(-0.48, -0.008), vec2(-0.60, 0.19 * sw)));
  d = min(d, tri(q, vec2(-0.42, -0.01), vec2(-0.48, 0.006), vec2(-0.56, -0.12 * sw)));
  return smoothstep(0.006, -0.002, d);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * R) / R.y;
  float t = T;

  // a still camera, looking a little up towards the light
  vec3 ro = vec3(0.0, -0.6, 0.0);
  float yaw = 0.05;
  float pitch = 0.14;
  vec3 fw = normalize(vec3(sin(yaw) * cos(pitch), sin(pitch), -cos(yaw) * cos(pitch)));
  vec3 rt = normalize(cross(fw, vec3(0, 1, 0)));
  vec3 up = cross(rt, fw);
  vec3 rd = normalize(fw * 1.5 + rt * uv.x + up * uv.y);

  vec3 col = water(rd);
  float tHit = 60.0;

  if (rd.y > 0.0) {
    // the surface from below
    tHit = (SURF - ro.y) / rd.y;
    vec3 p = ro + rd * tHit;
    float e = 0.15;
    float h = wave(p.xz);
    vec3 n = normalize(vec3(-(wave(p.xz + vec2(e, 0)) - h) / e * 0.9, 1.0, -(wave(p.xz + vec2(0, e)) - h) / e * 0.9));
    // Snell's window: steep rays see the sky (brightest towards the sun), past ~49 degrees the surface mirrors the
    // water below; blended, not switched, so the waves shimmer instead of tearing
    float win = smoothstep(0.6, 0.78, dot(rd, n));
    vec3 tr = refract(rd, -n, 0.75);
    float sun = pow(max(dot(normalize(tr + vec3(0.0, 0.001, 0.0)), normalize(SUN)), 0.0), 24.0);
    vec3 sky = mix(ACC * 1.45 + 0.2, vec3(1.0), 0.3 + 0.7 * sun);
    vec3 mirror = water(reflect(rd, -n)) * 0.8 + ACC * caustic(p.xz * 0.09, t * 0.3) * 0.35;
    vec3 s = mix(mirror, sky, win);
    col = mix(s, water(rd), 1.0 - exp(-tHit * 0.06));
  } else {
    // the floor: low dunes under drifting caustics
    tHit = (FLOOR - ro.y) / rd.y;
    vec3 p = ro + rd * tHit;
    float dune = noise(p.xz * 0.25) * 0.6 + noise(p.xz * 1.3) * 0.15;
    vec3 f = mix(TEXT * 0.55, DEEP * 0.95, dune);
    float c = caustic(p.xz * 0.11, t * 0.35) + caustic(p.xz * 0.07 + 0.3, t * 0.27) * 0.6;
    f += ACC * c * 0.9 + vec3(c * 0.12);
    col = mix(f, water(rd), 1.0 - exp(-tHit * 0.07));
  }

  // the manta, gliding just under the surface across the view; it wraps far outside the frame
  if (rd.y > 0.0) {
    float tm = (MANTA_Y - ro.y) / rd.y;
    if (tm < tHit) {
      vec3 mc = vec3(mod(t * 0.85, 80.0) - 40.0, MANTA_Y, ro.z - 16.0 + sin(t * 0.05) * 3.0);
      vec2 head = normalize(vec2(1.0, 0.18 * cos(t * 0.05)));
      vec2 d = (ro + rd * tm).xz - mc.xz;
      float m = manta(vec2(dot(d, vec2(-head.y, head.x)), dot(d, head)), t * 1.1);
      if (m > 0.0) {
        col = mix(col, mix(TEXT * 0.45, water(rd), 1.0 - exp(-tm * 0.055)), m * 0.92);
        tHit = tm;
      }
    }
  }

  // the shark: one slow pass across the haze, ~80 s to cross, wrapping far outside the frame
  {
    float zs = -24.0;
    float ts = (zs - ro.z) / rd.z;
    if (ts > 0.0 && ts < tHit) {
      vec3 p = ro + rd * ts;
      float L = 6.5;
      vec2 c = vec2(mod(t * 0.35 + 33.0, 110.0) - 55.0, -0.4 + sin(t * 0.08) * 0.5);
      float m = shark((p.xy - c) / L, t * 0.9);
      if (m > 0.0) {
        col = mix(col, mix(TEXT * 0.3, water(rd), 1.0 - exp(-ts * 0.045)), m * 0.95);
        tHit = ts;
      }
    }
  }

  // deeper water: everything but the light is pressed down, so the shafts carry the scene
  col *= 0.5;

  // light shafts marched through the volume; interleaved-gradient jitter so the steps don't band
  float j = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))));
  float far = min(tHit, 34.0);
  float acc = 0.0;
  for (int i = 0; i < 26; i++) {
    float d = (float(i) + j) / 26.0 * far;
    vec3 p = ro + rd * d;
    acc += shaft(p) * exp(-d * 0.075) * exp((p.y - SURF) * 0.09);
  }
  col += (ACC * 0.5 + 0.3) * acc * far / 26.0 * 0.3;

  // the god rays: a fan of hard-edged beams from the sun just above the top edge (the camera is still, so they can
  // be laid out on screen), each one slowly widening, narrowing and fading
  vec2 src = vec2(0.28, 0.85);
  vec2 dv = uv - src;
  float ang = atan(dv.x, -dv.y);
  float r = length(dv);
  float beams = noise(vec2(ang * 13.0, t * 0.12)) * noise(vec2(ang * 29.0 + 7.0, -t * 0.09));
  beams = smoothstep(0.12, 0.5, beams);
  float fan = smoothstep(1.25, 0.2, abs(ang + 0.15));
  vec3 beam = mix(ACC * 1.2, vec3(0.9, 0.92, 1.0), 0.45);
  col += beam * beams * fan * exp(-r * 1.05) * 1.05;
  // the glow where they start
  col += beam * exp(-r * 2.6) * 0.45;


  // quieter water behind the words in the middle
  col *= mix(1.0, 0.62, smoothstep(0.95, 0.05, length((uv - vec2(0.0, -0.02)) * vec2(0.75, 1.0))));
  col *= 1.0 - 0.25 * dot(uv * 0.6, uv * 0.6);
  col += (h21(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}";

export function Sea() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas?.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!canvas || !gl) return;
    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn("sea shader:", gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const uR = gl.getUniformLocation(prog, "R");
    const uT = gl.getUniformLocation(prog, "T");

    // water is soft: render below device resolution and let the browser scale it up
    const size = () => {
      const k = Math.min(devicePixelRatio, 2) * 0.6;
      canvas.width = Math.round(canvas.clientWidth * k);
      canvas.height = Math.round(canvas.clientHeight * k);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    size();
    addEventListener("resize", size);

    const draw = (t: number) => {
      gl.uniform2f(uR, canvas.width, canvas.height);
      gl.uniform1f(uT, t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.style.opacity = "1";
    };

    let frame = 0;
    // reduced motion: one still frame, with the shark in view
    if (reducedMotion()) draw(40);
    else {
      const start = performance.now() - 40_000;
      const loop = (now: number) => {
        draw((now - start) / 1000);
        frame = requestAnimationFrame(loop);
      };
      frame = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("resize", size);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 size-full opacity-0 transition-opacity duration-[1500ms]" />;
}
