import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Reveal } from "./motion";

// Layout and control primitives for every page (docs/design/SYSTEM.md). Server-safe; Reveal is the only client part.

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-7xl px-5 sm:px-8 ${className}`}>{children}</div>;
}

export function Section({ children, id, labelledBy, className = "" }: { children: ReactNode; id?: string; labelledBy?: string; className?: string }) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={`scroll-mt-24 py-16 lg:py-24 ${className}`}>
      <Container>{children}</Container>
    </section>
  );
}

// The one size for a public page's title (its h1). The landing's hero is the only larger one.
export const pageTitle = "font-heading text-[clamp(2.4rem,4.4vw,3.5rem)] leading-[1.04] tracking-[-0.045em]";

// Title in ink and its lead in grey, one under the other at the same size; content goes below at mt-10 lg:mt-12.
export function SectionHead({ id, title, lead, titleWidth = "max-w-[34ch]", className = "" }: { id: string; title: ReactNode; lead?: ReactNode; titleWidth?: string; className?: string }) {
  const line = "font-heading text-[clamp(1.6rem,2.5vw,2.25rem)] leading-[1.16] tracking-[-0.035em]";
  return (
    <div className={className}>
      <Reveal as="h2" id={id} className={`${line} ${titleWidth}`}>
        {title}
      </Reveal>
      {lead && (
        <Reveal as="p" delay={0.08} className={`${line} max-w-[44ch] text-ink/60`}>
          {lead}
        </Reveal>
      )}
    </div>
  );
}

const base =
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition duration-200 ease-out active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0";
const variants = {
  primary: "bg-accent-deep text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.22),0_1px_2px_rgb(22_27_34/0.18)] hover:bg-accent-hover hover:-translate-y-px",
  secondary: "bg-surface text-ink shadow-card hover:-translate-y-px hover:shadow-[0_0_0_1px_color-mix(in_oklab,var(--color-ink)_14%,transparent),0_4px_12px_-4px_rgb(22_27_34/0.12)]",
  ghost: "text-ink/80 hover:bg-ink/[0.05] hover:text-ink",
  ink: "bg-ink text-on-ink hover:bg-ink/85",
};
const sizes = { sm: "h-9 px-3.5 text-[13px]", md: "h-11 px-5 text-[14px]", lg: "h-12 px-6 text-[15px]" };
type Look = { variant?: keyof typeof variants; size?: keyof typeof sizes; className?: string };

export const buttonClass = ({ variant = "primary", size = "md", className = "" }: Look = {}) => `${base} ${variants[variant]} ${sizes[size]} ${className}`;

// A link that looks like a button (internal routes use next/link; external ones a plain anchor).
export function ButtonLink({ href, children, variant, size, className, ...rest }: Look & { href: string; children: ReactNode } & Omit<ComponentProps<"a">, "href" | "className">) {
  const cls = buttonClass({ variant, size, className });
  return href.startsWith("/") ? (
    <Link href={href} className={cls} {...rest}>
      {children}
    </Link>
  ) : (
    <a href={href} className={cls} {...rest}>
      {children}
    </a>
  );
}

export function Button({ children, variant, size, className, type = "button", ...rest }: Look & ComponentProps<"button">) {
  return (
    <button type={type} className={buttonClass({ variant, size, className })} {...rest}>
      {children}
    </button>
  );
}

// The one card: white, a hairline, 16px corners.
export function Card({ children, className = "", as: As = "div" }: { children: ReactNode; className?: string; as?: "div" | "article" | "li" }) {
  return <As className={`rounded-2xl bg-surface shadow-card ${className}`}>{children}</As>;
}

// Keeps the last two words of a line together, so a heading or button never ends on a lone word.
export const keepLast = (text: string) => text.replace(/\s+(\S+)\s*$/, " $1");
