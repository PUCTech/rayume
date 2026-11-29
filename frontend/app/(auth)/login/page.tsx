import type { Metadata } from "next";
import { share } from "../../share";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { LoginForm } from "../form";

const serif = GeistSerifRegular.className;

export const metadata: Metadata = share("Sign in · Rayume", "Sign in to Rayume to pick up your resumes where you left them.");

export default async function Login({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;
  return (
    <>
      <h1 className={`${serif} text-[clamp(2.25rem,10vw,2.6rem)] leading-[1.05] tracking-[-0.03em]`}>Welcome back</h1>
      <p className="mt-3 text-ink/65">Sign in to pick up your resumes where you left them.</p>
      <LoginForm oauthFailed={error === "oauth_failed"} />
    </>
  );
}
