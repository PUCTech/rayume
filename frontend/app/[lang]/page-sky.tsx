import { StageCanvas } from "./(home)/stage-canvas";

export function PageSky({ piece = "sky", className = "" }: { piece?: "sky" | "skyWide" | "skyPlain"; className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-x-0 -top-24 -z-10 h-[38rem] ${className}`}>
      <StageCanvas piece={piece} className="size-full [mask-image:linear-gradient(black_45%,transparent)]" />
    </div>
  );
}
