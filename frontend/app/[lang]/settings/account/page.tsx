import type { Metadata } from "next";
import { AccountPage } from "./account";

export const metadata: Metadata = { title: "Account and data · Rayume", robots: { index: false } };

export default function Page() {
  return <AccountPage />;
}
