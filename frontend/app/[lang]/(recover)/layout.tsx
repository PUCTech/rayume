import type { ReactNode } from "react";
import { Wordmark } from "../(auth)/chrome";
import { Quiet } from "../(auth)/frame";

// Getting back into an account (/forgot-password): the same card as sign in.
export default function RecoverLayout({ children }: { children: ReactNode }) {
  return (
    <Quiet head={<Wordmark />}>{children}</Quiet>
  );
}
