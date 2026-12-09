import { Signed } from "../shell";
import { About } from "./about";

export default function Page() {
  return (
    <Signed>
      <About />
    </Signed>
  );
}
