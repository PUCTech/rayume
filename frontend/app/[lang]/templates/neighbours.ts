import type { Template } from "./api";

const shape = (t: Template) => [t.language, t.layout, t.color, t.density, t.name].map((v) => v ?? "").join("|");
const alike = (a: Template | undefined, b: Template) => (a ? 4 * +(a.layout === b.layout) + 2 * +(a.color === b.color) + +(a.density === b.density) : 0);

export function neighbours(all: Template[], slug: string, fills: (slug: string) => boolean, n = 4) {
  const ring = [...all].sort((a, b) => (shape(a) < shape(b) ? -1 : 1));
  const at = ring.findIndex((t) => t.slug === slug);
  const rest = at < 0 ? ring : [...ring.slice(at + 1), ...ring.slice(0, at)];
  return {
    fillable: rest.filter((t) => fills(t.slug)).sort((a, b) => alike(ring[at], b) - alike(ring[at], a)).slice(0, n),
    others: rest.filter((t) => !fills(t.slug)).slice(0, n),
  };
}
