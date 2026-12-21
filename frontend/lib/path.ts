"use client";

import { usePathname } from "next/navigation";
import { langs } from "./i18n";

const internal = new RegExp(`^/(?:${langs.join("|")})(?=/|$)`);
export const barePath = (path: string) => path.replace(internal, "") || "/";

// The address as the browser shows it. The proxy rewrites /settings to /en/settings, so while a page is prerendered
// usePathname() says the internal path and in the browser the public one: comparing it raw renders two different trees,
// and React throws the server's away (hydration error #418).
export const usePath = () => barePath(usePathname());
