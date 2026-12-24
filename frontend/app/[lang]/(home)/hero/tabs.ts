import { CanvasTexture, LinearFilter } from "three";
import { job, otherJobs } from "../story";

const all = [job, ...otherJobs, { company: "Spotify", logo: "/logos/spotify.svg", brand: "#159a45" }, { company: "Vercel", logo: "/logos/vercel.svg", brand: "#0c0e14" }];
export const companies = all.map((c) => ({ name: c.company, logo: c.logo, brand: c.brand }));

export async function glyph({ name, logo }: { name: string; logo: string }) {
  const svg = (await (await fetch(logo)).text()).replace("<svg ", '<svg width="96" height="96" ');
  const img = new Image();
  img.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  await Promise.all([img.decode(), document.fonts.ready]);
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [612, 208];
  const g = canvas.getContext("2d")!;
  g.drawImage(img, 178, 66, 76, 76);
  g.font = `600 76px ${getComputedStyle(document.body).fontFamily}`;
  g.textBaseline = "middle";
  g.fillText(name, 272, 108, 318);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = "white";
  g.fillRect(0, 0, 612, 208);
  const t = new CanvasTexture(canvas);
  t.minFilter = LinearFilter;
  t.generateMipmaps = false;
  t.anisotropy = 8;
  return t;
}
