import type { ComponentProps } from "react";

export const icon =
  "grid size-9 shrink-0 place-items-center rounded-full text-ink/65 transition duration-150 hover:bg-ink/[0.06] hover:text-ink active:scale-95 disabled:pointer-events-none disabled:opacity-40 pointer-coarse:size-11";

export const IconButton = ({ label, className = "", ...props }: { label: string } & ComponentProps<"button">) => (
  <button type="button" aria-label={label} title={label} className={`${icon} ${className}`} {...props} />
);
