import { Suspense } from "react";
import { privateTitle } from "../share";
import { CalendarSkeleton } from "../skeletons";
import { Calendar } from "./calendar";

export const generateMetadata = privateTitle({ en: "Calendar", "pt-BR": "Calendário" });

// the open event is in the URL (?event=<id>), which is only known in the browser
export default function CalendarPage() {
  return (
    <Suspense fallback={<CalendarSkeleton />}>
      <Calendar />
    </Suspense>
  );
}
