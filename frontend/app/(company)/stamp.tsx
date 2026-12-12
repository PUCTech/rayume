import { Mark } from "../logo";

// A postage stamp: the mark on ultramarine, its edge punched with holes by a mask, cancelled by a São Paulo postmark.
export function Stamp({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`rotate-3 ${className}`}>
      <div
        className="grid size-20 place-items-center bg-accent-deep sm:size-24"
        style={{
          mask: "radial-gradient(circle, transparent 2.5px, #000 3px) -4px -4px / 8px 8px, linear-gradient(#000, #000) center / calc(100% - 8px) calc(100% - 8px) no-repeat",
        }}
      >
        <div className="grid size-[calc(100%-16px)] place-items-center ring-1 ring-white/40">
          <Mark className="h-8 w-auto text-white sm:h-10" />
        </div>
      </div>
      <div className="absolute -left-[4.5rem] top-8 z-10 grid size-20 -rotate-12 place-items-center rounded-full text-center text-[9px] font-medium leading-tight tracking-wide text-ink/50 ring-2 ring-ink/30 sm:-left-[5.5rem] sm:size-24 sm:text-[10px]">
        SÃO PAULO
        <br />
        DEC 2026
      </div>
      {/* the cancel: wavy lines running from the postmark across the stamp */}
      <svg viewBox="0 0 120 34" className="absolute -left-1 top-12 z-10 w-24 -rotate-12 text-ink/30 sm:top-14 sm:w-28" fill="none" stroke="currentColor" strokeWidth="2">
        {[4, 17, 30].map((y) => (
          <path key={y} d={`M0 ${y}q7.5-4 15 0t15 0 15 0 15 0 15 0 15 0 15 0 15 0`} />
        ))}
      </svg>
    </div>
  );
}
