import { Signed } from "../shell";
import { sources } from "../../templates/detail";
import { Template } from "./pick";

// every template's LaTeX, so the step can set each one with the user's own details
export default async function Page() {
  const tex = await sources();
  return (
    <Signed>
      <Template tex={tex} />
    </Signed>
  );
}
