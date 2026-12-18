import { Suspense } from "react";
import Link from "next/link";
import { Gate } from "../gate";
import { Connect, Skeleton } from "./connect";
import { Mark } from "../logo";
import { privateTitle } from "../share";

export const generateMetadata = privateTitle({ en: "Connect an app", "pt-BR": "Conectar um app" });

const card = <Skeleton />;

// "Connect Rayume" from an AI app (docs/backend/endpoints/mcp.md): the API's /oauth/authorize sends the browser here
// with the app's request in the query. Signed out, the gate goes to sign in and comes back with the same query.
// A calm card on paper: a consent screen should look like the product it gives access to, not like an ad.
export default function ConnectPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center bg-paper px-5 pb-12 pt-8 font-sans text-ink antialiased sm:pt-12">
      <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-full px-2 font-heading text-[22px] tracking-[-0.01em]">
        <Mark className="h-6 w-auto" />
        Rayume
      </Link>
      <div className="flex w-full flex-1 items-center justify-center py-10">
        <Gate fallback={card}>
          <Suspense fallback={card}>
            <Connect />
          </Suspense>
        </Gate>
      </div>
    </main>
  );
}
