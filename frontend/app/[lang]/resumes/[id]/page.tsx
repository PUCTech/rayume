import { Suspense } from "react";
import { Gate } from "../../gate";
import { EditorSkeleton } from "../../skeletons";
import { sources } from "../../templates/detail";
import { Open } from "./open";
import { privateTitle } from "../../share";

export const generateMetadata = privateTitle({ en: "Resume", "pt-BR": "Currículo" });

// Every template's LaTeX goes to the page, since which resume (and so which template) this is comes from the
// API in the browser; Open picks it out. It reads the id from the URL, which only exists at request time, so it
// renders inside Suspense and the rest of the page prerenders.
export default async function ResumePage() {
  return (
    <Gate fallback={<EditorSkeleton />}>
      <Suspense fallback={<EditorSkeleton />}>
        <Open tex={await sources()} />
      </Suspense>
    </Gate>
  );
}
