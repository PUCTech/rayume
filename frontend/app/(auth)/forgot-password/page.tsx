import type { Metadata } from "next";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { share } from "../../share";
import { ForgotForm } from "../form";

const serif = GeistSerifRegular.className;

export const metadata: Metadata = share("Reset your password · Rayume", "Get a link to choose a new Rayume password.");

export default function Forgot() {
  return (
    <>
      <h1 className={`${serif} text-[clamp(2.25rem,10vw,2.6rem)] leading-[1.05] tracking-[-0.03em]`}>Reset your password</h1>
      <p className="mt-3 text-ink/65">We&apos;ll email you a link to choose a new one.</p>
      <ForgotForm />
    </>
  );
}
