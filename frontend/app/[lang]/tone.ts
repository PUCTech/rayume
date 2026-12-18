import type { CSSProperties } from "react";

// The blue table and the paper sheet (docs/design/README.md, Blue field). On the table --color-ink turns white, so
// every ink class (text-ink/70, ring-ink/10, shadow-card's hairline) reads on the ultramarine without a second set of
// classes; a sheet sets the light values back. Use on a part that also pins data-theme="light", or under it.
export const field = { "--color-ink": "#fff", "--color-surface": "rgb(255 255 255 / 0.1)", "--color-on-ink": "#161b22", "--color-mist": "rgb(255 255 255 / 0.14)" } as CSSProperties;
export const sheet = { "--color-ink": "#161b22", "--color-surface": "#fff", "--color-on-ink": "#fff", "--color-mist": "#e9e3d9" } as CSSProperties;
