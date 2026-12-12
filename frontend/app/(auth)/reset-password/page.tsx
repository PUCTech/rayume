import type { Metadata } from "next";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { share } from "../../share";
import { ResetForm } from "../form";

const serif = GeistSerifRegular.className;

// the link's token is in the fragment; no-referrer anyway, in case the page links out
export const metadata: Metadata = { ...share("Choose a new password · Rayume", "Choose a new Rayume password."), referrer: "no-referrer", robots: { index: false } };

export default function Reset() {
  return (
    <>
      <h1 className={`${serif} text-[clamp(2.25rem,10vw,2.6rem)] leading-[1.05] tracking-[-0.03em]`}>Choose a new password</h1>
      <p className="mt-3 text-ink/65">This signs you out everywhere else.</p>
      <ResetForm />
    </>
  );
}
