import type { ReactNode } from "react";
import Image from "next/image";
import background from "../../../public/auth/reset-bg.jpg";

// Getting back into an account (/forgot-password): one card in the middle of the screen over the sign-up page's
// manta, blurred and faint, so the steps are the only thing to read. The photo is the Unsplash one the auth
// pages credit (docs/design/README.md#assets), cropped to 1920x1080.
export default function RecoverLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate grid min-h-dvh place-items-center overflow-hidden bg-paper px-4 py-10 font-sans text-ink antialiased sm:px-6">
      <Image src={background} alt="" priority placeholder="blur" sizes="100vw" className="pointer-events-none absolute inset-0 -z-10 size-full scale-110 object-cover opacity-35 blur-md" />
      {/* paper wash at the edges, so the card's ring and the small print stay on a calm ground */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,transparent_30%,var(--color-paper)_95%)]" />
      {children}
    </div>
  );
}
