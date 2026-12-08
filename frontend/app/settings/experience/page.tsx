import type { Metadata } from "next";
import { Experience } from "./experience";

export const metadata: Metadata = { title: "Your experience · Rayume", robots: { index: false } };

export default function ExperiencePage() {
  return <Experience />;
}
