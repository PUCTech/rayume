import { Skeleton } from "@/components/ui/skeleton";
import { LoadingLabel } from "../../loading-label";

const Bone = ({ className }: { className: string }) => <Skeleton className={`rounded-full ${className}`} />;

// A resume page as bones: the name and contact line, a summary, then sections of a heading, a rule and bullets.
// The editor shows it while the first PDF is typeset, and the route while the resume loads.
export function SheetBones({ className = "" }: { className?: string }) {
  const section = (bullets: string[], key: number) => (
    <div key={key} className="mt-[6%]">
      <Bone className="h-2.5 w-[22%]" />
      <div className="mt-2 h-px bg-ink/10" />
      <div className="mt-3 flex justify-between">
        <Bone className="h-2 w-[30%]" />
        <Bone className="h-2 w-[18%]" />
      </div>
      <div className="mt-2.5 grid gap-2 pl-[3%]">
        {bullets.map((w, i) => (
          <Bone key={i} className={`h-2 ${w}`} />
        ))}
      </div>
    </div>
  );
  return (
    <div aria-hidden className={`aspect-[8.5/11] w-full rounded-[3px] bg-surface px-[8%] pt-[8%] shadow-float ${className}`}>
      <Bone className="mx-auto h-4 w-[34%]" />
      <Bone className="mx-auto mt-3 h-2 w-[58%]" />
      <div className="mt-[5%] grid gap-2">
        <Bone className="h-2 w-full" />
        <Bone className="h-2 w-[72%]" />
      </div>
      {[["w-[92%]", "w-[84%]", "w-[66%]"], ["w-[88%]", "w-[58%]"], ["w-[80%]"]].map(section)}
    </div>
  );
}

// The editor while the resume loads (route changes, the session, the API): the same bar, toolbar and panels as
// the loaded page, so nothing moves when it lands. The side panels show from lg, as the editor opens them.
export function EditorSkeleton() {
  return (
    <div role="status" aria-busy="true" className="flex h-dvh flex-col overflow-hidden bg-paper">
      <LoadingLabel />
      <div aria-hidden className="contents">
        <div className="flex h-14 shrink-0 items-center gap-3 border-b border-ink/10 px-3 sm:px-4">
          <Skeleton className="size-9 rounded-full" />
          <Bone className="h-5 w-44 max-sm:w-28" />
          <Skeleton className="ml-auto h-9 w-9 rounded-full sm:w-32" />
          <Skeleton className="h-9 w-24 rounded-full" />
        </div>
        <div className="flex h-11 shrink-0 items-center gap-2 border-b border-ink/10 px-3 sm:px-4">
          {["w-7", "w-7", "w-7"].map((w, i) => (
            <Skeleton key={i} className={`h-7 ${w} rounded-full`} />
          ))}
          <Bone className="ml-2 h-3 w-24 max-sm:hidden" />
          <Bone className="h-3 w-12 max-sm:hidden" />
          <Bone className="h-3 w-20 max-sm:hidden" />
        </div>
        <div className="flex min-h-0 flex-1">
          <div className="hidden w-[320px] shrink-0 flex-col gap-4 border-r border-ink/10 p-4 lg:flex">
            <Bone className="h-3.5 w-20" />
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="grid gap-2">
                <Bone className="h-2.5 w-16" />
                <Skeleton className="h-10 rounded-xl" />
              </div>
            ))}
            <Bone className="mt-4 h-3.5 w-24" />
            <Skeleton className="h-24 rounded-xl" />
          </div>
          <div className="flex min-w-0 flex-1 justify-center overflow-hidden bg-shallows px-4 pt-16 sm:px-8">
            <SheetBones className="h-fit max-w-[620px]" />
          </div>
          <div className="hidden w-[400px] shrink-0 flex-col border-l border-ink/10 lg:flex">
            <div className="flex h-12 items-center border-b border-ink/10 px-4">
              <Bone className="h-3 w-24" />
            </div>
            <div className="mt-auto grid gap-3 p-4">
              <Bone className="h-5 w-28" />
              <Bone className="h-3 w-full" />
              <Bone className="h-3 w-3/4" />
              <Skeleton className="mt-3 h-24 rounded-2xl" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
