import type { ReactNode } from "react";
import { Wordmark } from "./chrome";
import { Frame } from "./frame";
import { Story } from "./story";

// Sign up gets the split with Lucas's story; sign in, reset and verify a quiet card over the sky (frame.tsx).
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <Frame head={<Wordmark />} story={<Story />}>
      {children}
    </Frame>
  );
}
