import { sources } from "../templates/detail";
import { Signed } from "./shell";
import { Desk } from "./desk";
import { Restored } from "../restored";
import { Toaster } from "../toast";

// Onboarding is one page: hand over a CV, then the resume is set in front of you while Rayume asks about what the
// CV left out. Every template's LaTeX comes along, so the page can set the user's own resume in each one.
export default async function Onboarding() {
  const tex = await sources();
  return (
    <Signed>
      <Desk tex={tex} />
      <Toaster />
      <Restored />
    </Signed>
  );
}
