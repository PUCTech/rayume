import type { Metadata } from "next";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { share } from "../../share";
import { VerifyForm } from "../form";

const serif = GeistSerifRegular.className;

// the link's token is in the fragment; no-referrer anyway, in case the page links out
export const metadata: Metadata = { ...share("Confirm your email · Rayume", "Confirm your Rayume email."), referrer: "no-referrer", robots: { index: false } };

export default function Verify() {
  return (
    <>
      <h1 className={`${serif} text-[clamp(2.25rem,10vw,2.6rem)] leading-[1.05] tracking-[-0.03em]`}>Confirm your email</h1>
      <VerifyForm />
    </>
  );
}
