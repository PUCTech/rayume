// The landing's resume with a face (hero/world.ts), drawn smooth: awake with open eyes, or asleep. Always a white page
// with dark ink, like the ones in the world, so it looks the same at night.
export function Page({ color, awake }: { color: string; awake: boolean }) {
  const eye = "origin-center transition-transform duration-300 [transform-box:fill-box] motion-reduce:transition-none";
  return (
    <svg data-theme="light" viewBox="0 0 104 146" className="block w-full overflow-visible rounded-[22px] text-ink drop-shadow-[0_10px_14px_rgb(22_27_34/0.16)] outline-accent-text group-has-focus-visible:outline-2 group-has-focus-visible:outline-offset-4">
      <rect width="104" height="146" rx="22" fill="white" />
      <path d="M0 22A22 22 0 0 1 22 0H82A22 22 0 0 1 104 22V30H0Z" fill={color} />
      <rect x="32" y="13" width="40" height="6" rx="3" fill="white" opacity="0.9" />
      <g fill="currentColor">
        <ellipse cx="35" cy="58" rx="6" ry="8" className={`${eye} ${awake ? "" : "scale-y-[0.16]"}`} />
        <ellipse cx="69" cy="58" rx="6" ry="8" className={`${eye} ${awake ? "" : "scale-y-[0.16]"}`} />
      </g>
      <g fill="white" className={`transition-opacity duration-200 ${awake ? "" : "opacity-0"}`}>
        <circle cx="37.2" cy="54.5" r="2.2" />
        <circle cx="71.2" cy="54.5" r="2.2" />
      </g>
      <g fill="var(--color-error)" opacity="0.22">
        <ellipse cx="22" cy="71" rx="7" ry="4.5" />
        <ellipse cx="82" cy="71" rx="7" ry="4.5" />
      </g>
      <path d="M44 70Q52 78 60 70" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
      <g fill="currentColor" opacity="0.14">
        <rect x="24" y="94" width="56" height="5" rx="2.5" />
        <rect x="24" y="106" width="44" height="5" rx="2.5" />
        <rect x="24" y="118" width="50" height="5" rx="2.5" />
      </g>
    </svg>
  );
}
