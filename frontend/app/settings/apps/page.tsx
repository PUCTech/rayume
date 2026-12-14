import type { Metadata } from "next";
import { Apps } from "./apps";

export const metadata: Metadata = { title: "Connected apps · Rayume", robots: { index: false } };

export default function AppsPage() {
  return <Apps />;
}
