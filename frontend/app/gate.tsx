"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { currentUser, hasSession } from "@/lib/auth";

// The signed-in pages show their skeleton until the session is known: signed out, they'd flash their shell and
// then reload into /login. replace, not push, so Back skips the page that sent you to sign in. A token already in
// memory (a link from another signed-in page) shows them at once; the server and a fresh load start on the skeleton.
export function Gate({ fallback, children }: { fallback: ReactNode; children: ReactNode }) {
  const router = useRouter();
  const [ok, setOk] = useState(hasSession);
  useEffect(() => {
    if (ok) return;
    currentUser().then(
      (user) => (user ? setOk(true) : router.replace(`/login?${new URLSearchParams({ redirect_to: location.pathname + location.search })}`)),
      // API unreachable: the page shows its own error
      () => setOk(true),
    );
  }, [ok, router]);
  return ok ? children : fallback;
}
