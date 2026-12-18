import { Suspense } from "react";
import { Gate } from "../gate";
import { Connect, Skeleton } from "./connect";
import { Sea } from "./sea";
import { privateTitle } from "../share";

export const generateMetadata = privateTitle({ en: "Connect an app", "pt-BR": "Conectar um app" });

const card = <Skeleton />;

// "Connect Rayume" from an AI app (docs/backend/endpoints/mcp.md): the API's /oauth/authorize sends the browser here
// with the app's request in the query. Signed out, the gate goes to sign in and comes back with the same query.
export default function ConnectPage() {
  return (
    // data-theme light: the water and the white words on it keep their light-mode colours, like the home band's ocean
    <main data-theme="light" className="relative isolate grid min-h-dvh place-items-center overflow-hidden bg-accent px-6 py-12 font-sans text-white antialiased">
      <Sea />
      <Gate fallback={card}>
        <Suspense fallback={card}>
          <Connect />
        </Suspense>
      </Gate>
    </main>
  );
}
