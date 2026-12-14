import { Suspense } from "react";
import type { Metadata } from "next";
import { Gate } from "../gate";
import { Connect } from "./connect";

export const metadata: Metadata = { title: "Connect an app · Rayume", robots: { index: false } };

const card = <div className="h-80 w-full max-w-md animate-pulse rounded-[28px] bg-mist motion-reduce:animate-none" />;

// "Connect Rayume" from an AI app (docs/backend/endpoints/mcp.md): the API's /oauth/authorize sends the browser here
// with the app's request in the query. Signed out, the gate goes to sign in and comes back with the same query.
export default function ConnectPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-paper px-4 py-10 font-sans text-ink antialiased">
      <Gate fallback={card}>
        <Suspense fallback={card}>
          <Connect />
        </Suspense>
      </Gate>
    </main>
  );
}
