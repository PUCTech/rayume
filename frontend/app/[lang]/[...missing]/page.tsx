import { notFound } from "next/navigation";

// Every address goes through [lang] (proxy.ts), so an unknown one lands here and gets the site's 404.
export default function Missing() {
  notFound();
}
