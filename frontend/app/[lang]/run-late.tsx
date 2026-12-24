"use client";

import { useLayoutEffect } from "react";

// The <head> script again, for the pages the server can't finish (a 404): Next draws those in the browser, where a
// <script> React adds never runs, so dark mode was lost there.
export function RunLate({ code }: { code: string }) {
  useLayoutEffect(() => {
    if ("headRan" in window) return;
    const s = document.createElement("script");
    s.textContent = code;
    document.head.append(s);
    s.remove();
  }, [code]);
  return null;
}
