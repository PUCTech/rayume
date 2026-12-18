import { useId, type ReactNode, type SVGProps } from "react";

// Flags drawn as icons, not emoji (emoji flags look different, or are letters, on Windows and some Androids).
// The iOS emoji look: a flat 4:3 card, rounded corners, a soft sheen and a hairline edge. The hex values are the
// flags' own colours, artwork like a logo, so they sit outside the design tokens.
type Props = SVGProps<SVGSVGElement>;

function Card({ children, ...props }: Omit<Props, "children"> & { children: (id: string) => ReactNode }) {
  const id = "flag" + useId().replace(/[^\w-]/g, ""); // useId has characters url(#...) chokes on
  return (
    <svg viewBox="0 0 24 18" width="1.33em" height="1em" {...props}>
      <defs>
        <clipPath id={`${id}c`}>
          <rect width="24" height="18" rx="2.5" />
        </clipPath>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.28" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.12" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        {children(id)}
        <rect width="24" height="18" fill={`url(#${id}g)`} />
      </g>
      <rect x="0.25" y="0.25" width="23.5" height="17.5" rx="2.3" fill="none" stroke="#000" strokeOpacity="0.14" strokeWidth="0.5" />
    </svg>
  );
}

export function FlagBR(props: Props) {
  return (
    <Card {...props}>
      {(id) => (
        <>
          <rect width="24" height="18" fill="#009C3B" />
          <path d="M12 2 21.6 9 12 16 2.4 9Z" fill="#FFDF00" />
          <clipPath id={`${id}o`}>
            <circle cx="12" cy="9" r="4.3" />
          </clipPath>
          <circle cx="12" cy="9" r="4.3" fill="#002776" />
          <path d="M7.4 7.9Q12.3 6.9 16.8 10.4" fill="none" stroke="#fff" strokeWidth="0.85" clipPath={`url(#${id}o)`} />
        </>
      )}
    </Card>
  );
}

const stripes = Array.from({ length: 7 }, (_, i) => i * 2); // the red ones of 13
const stars = Array.from({ length: 20 }, (_, i) => [1.1 + (i % 5) * 1.85, 1.2 + Math.floor(i / 5) * 2.3]);

export function FlagUS(props: Props) {
  const h = 18 / 13;
  return (
    <Card {...props}>
      {() => (
        <>
          <rect width="24" height="18" fill="#fff" />
          {stripes.map((s) => (
            <rect key={s} y={s * h} width="24" height={h} fill="#B22234" />
          ))}
          <rect width="10" height={7 * h} fill="#3C3B6E" />
          {stars.map(([x, y]) => (
            <circle key={`${x},${y}`} cx={x} cy={y} r="0.42" fill="#fff" />
          ))}
        </>
      )}
    </Card>
  );
}
