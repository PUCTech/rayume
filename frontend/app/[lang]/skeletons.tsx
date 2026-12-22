import type { ReactNode } from "react";
import { GeistSerifRegular } from "geist/font/serif/regular";
import { Skeleton } from "@/components/ui/skeleton";
import { Mark } from "./logo";
import { LoadingLabel } from "./loading-label";

// What each page looks like while it loads: the same frame and spacing as the real page, its text and pictures
// as mist bones, so nothing jumps when the content lands. loading.tsx files show them on a navigation, and the
// signed-in pages show them while the session and their lists load.

const serif = GeistSerifRegular.className;

// Screen readers hear one "Loading" per page; the bones themselves are hidden from them.
function Busy({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <LoadingLabel />
      <div aria-hidden className="contents">
        {children}
      </div>
    </div>
  );
}

const Line = ({ className }: { className: string }) => <Skeleton className={`h-4 rounded-full ${className}`} />;

// ---- the signed-in app -------------------------------------------------------------------------------------------

// The signed-in frame (AppShell): the sidebar on the paper (brand, search and New, the sections; at its foot settings,
// help and you) and the page on its white sheet, or the phone's bar and tabs, drawn without the data the real one reads.
export function ShellSkeleton({ children }: { children: ReactNode }) {
  const brand = (
    <span className="inline-flex items-center gap-2">
      <Mark className="h-6 w-auto" />
      <span className={`${serif} text-[22px] leading-none`}>Rayume</span>
    </span>
  );
  return (
    <div className="min-h-dvh bg-paper font-sans text-ink antialiased max-lg:[--tabbar:calc(3.75rem+env(safe-area-inset-bottom))] lg:pl-64">
      <aside aria-hidden className="fixed inset-y-0 left-0 flex w-64 flex-col px-3 pb-3 pt-5 max-lg:hidden">
        <div className="mb-5 px-2">{brand}</div>
        <div className="flex gap-2">
          <Skeleton className="h-9 flex-1 rounded-full" />
          <Skeleton className="size-9 rounded-full" />
        </div>
        <div className="mt-5 flex flex-col gap-1">
          {["w-full", "w-11/12", "w-4/5", "w-3/4", "w-5/6"].map((w) => (
            <Skeleton key={w} className={`h-9 rounded-lg ${w}`} />
          ))}
        </div>
        <Skeleton className="mt-auto h-9 w-3/4 rounded-lg" />
        <Skeleton className="mb-10 mt-1 h-9 w-1/2 rounded-lg" />
        <div className="flex items-center gap-2.5 border-t border-ink/10 p-1.5 pt-3.5">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex-1">
            <Line className="h-3 w-24" />
            <Line className="mt-1.5 h-2.5 w-32" />
          </div>
        </div>
      </aside>
      <div aria-hidden className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-ink/10 bg-paper/90 pl-5 pr-3.5 sm:pl-8 sm:pr-6.5 lg:hidden">
        {brand}
        <Skeleton className="size-8 rounded-full" />
      </div>
      <div className="pb-(--tabbar) lg:py-2 lg:pr-2">
        <div className="min-h-[calc(100dvh-3.5rem-var(--tabbar))] bg-surface pb-px lg:min-h-[calc(100dvh-1rem)] lg:rounded-[20px] lg:shadow-card">{children}</div>
      </div>
      <div aria-hidden className="fixed inset-x-0 bottom-0 z-40 h-(--tabbar) border-t border-ink/10 bg-surface lg:hidden">
        <div className="mx-auto grid h-15 max-w-lg grid-cols-5 place-items-center">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="grid justify-items-center gap-1.5">
              <Skeleton className="size-5" />
              <Line className="h-2.5 w-12" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// PageHeader's title row (and its search pill)
function HeaderSkeleton({ search = true }: { search?: boolean }) {
  return (
    <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-4 px-5 pt-8 sm:px-8 lg:pt-12">
      <Skeleton className="mr-auto h-9 w-36 rounded-full" />
      {search && <Skeleton className="h-10 w-full rounded-full max-sm:order-last sm:w-64" />}
      <Skeleton className="h-10 w-12 rounded-full sm:w-32" />
    </div>
  );
}

// /resumes under its header: the master's row, then the cards or the list; also alone, while the page around it is drawn
export function CardsSkeleton({ count = 4, list }: { count?: number; list?: boolean }) {
  return (
    <Busy>
      <div className="mt-3 flex items-center gap-4 rounded-2xl bg-surface p-3 pr-4 shadow-card">
        <Skeleton className="aspect-[8.5/11] w-12 shrink-0 rounded-md" />
        <div className="flex-1">
          <Line className="w-32" />
          <Line className="mt-2 h-3 w-48 max-w-full" />
        </div>
        <Skeleton className="h-9 w-32 rounded-full max-sm:hidden" />
      </div>
      {list ? (
        <div className="mt-4 divide-y divide-ink/10 rounded-2xl bg-surface shadow-card">
          {Array.from({ length: count }, (_, i) => (
            <div key={i} className="flex items-center gap-4 px-3 py-2.5">
              <Skeleton className="aspect-[8.5/11] w-10 shrink-0 rounded-md" />
              <div className="flex-1">
                <Line className="w-40" />
                <Line className="mt-2 h-3 w-28" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
          {Array.from({ length: count }, (_, i) => (
            <div key={i} className="rounded-2xl bg-surface shadow-card">
              <div className="rounded-t-2xl bg-ink/[0.045] px-3.5 pt-3.5 sm:px-5 sm:pt-5">
                <Skeleton className="aspect-[8.5/6.6] rounded-b-none" />
              </div>
              <div className="border-t border-ink/10 px-4 py-4">
                <Line className="w-3/4" />
                <Line className="mt-2 h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      )}
    </Busy>
  );
}

// /home: the greeting and the box to type in, in the middle, beside the Master Resume's sheet
export function HomeSkeleton() {
  return (
    <Busy className="flex h-[calc(100dvh-3.5rem-var(--tabbar,3.75rem))] lg:h-[calc(100dvh-1rem)]">
      <div className="flex min-w-0 flex-1 flex-col items-center justify-center px-5 pb-36">
        <Skeleton className="h-9 w-64 rounded-lg" />
        <Line className="mt-4 w-80 max-w-full" />
        <Skeleton className="mt-7 h-12.5 w-full max-w-[42rem] rounded-[26px]" />
        <div className="mt-4 flex gap-2">
          <Skeleton className="h-8 w-24 rounded-full" />
          <Skeleton className="h-8 w-24 rounded-full" />
        </div>
      </div>
      <div className="w-[clamp(26rem,38vw,46rem)] shrink-0 border-l border-ink/10 max-xl:hidden">
        <div className="flex h-13 items-center border-b border-ink/10 px-3">
          <Skeleton className="h-9 w-40 rounded-full" />
        </div>
        <div className="px-5 pt-16">
          <Skeleton className="aspect-[8.5/11] rounded-sm" />
        </div>
      </div>
    </Busy>
  );
}

export function ResumesSkeleton() {
  return (
    <>
      <HeaderSkeleton />
      <div className="mx-auto max-w-6xl px-5 pb-20 pt-8 sm:px-8">
        <div className="flex min-h-11 items-center">
          <Line className="mr-auto w-24" />
          <Skeleton className="h-9 w-52 rounded-full" />
        </div>
        <CardsSkeleton />
      </div>
    </>
  );
}

// rows with a logo, two lines and an action, as jobs and experiences are listed
export function RowsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <Busy className="flex flex-col gap-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex items-center gap-4 rounded-2xl bg-surface p-4 shadow-card">
          <Skeleton className="size-9 shrink-0 rounded-lg" />
          <div className="min-w-0 flex-1">
            <Line className={i % 2 ? "w-1/2" : "w-2/3"} />
            <Line className="mt-2 h-3 w-1/3" />
          </div>
          <Skeleton className="h-9 w-24 shrink-0 rounded-full max-sm:hidden" />
        </div>
      ))}
    </Busy>
  );
}

// /jobs under its header: the three lanes; also alone, while the page around them is drawn
export function LanesSkeleton() {
  return (
    <Busy className="flex flex-col gap-4 xl:flex-row">
      {[2, 2, 1, 1].map((n, i) => (
        <div key={i} className="flex-1 rounded-2xl bg-ink/[0.035] p-2">
          <Line className="mx-2 my-2 h-3.5 w-24" />
          {Array.from({ length: n }, (_, k) => (
            <div key={k} className="mt-2 rounded-xl bg-surface p-3 shadow-card">
              <div className="flex items-center gap-3">
                <Skeleton className="size-9 rounded-lg" />
                <div className="flex-1">
                  <Line className="w-2/3" />
                  <Line className="mt-2 h-3 w-1/3" />
                </div>
              </div>
              <div className="mt-2.5 flex items-center justify-between">
                <Line className="h-5 w-14" />
                <Skeleton className="h-8 w-32 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ))}
    </Busy>
  );
}

export function JobsSkeleton() {
  return (
    <>
      <HeaderSkeleton />
      <div className="mx-auto max-w-6xl px-5 pb-20 pt-8 sm:px-8">
        <LanesSkeleton />
      </div>
    </>
  );
}

// the month's bar over its grid, or on a phone over its days
// /prep/<job>: the questions, with the resume beside them
export function PrepSkeleton() {
  return (
    <>
      <HeaderSkeleton search={false} />
      <div className="mx-auto grid max-w-6xl gap-12 px-5 pb-20 pt-14 sm:px-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <PrepBones />
        <Skeleton className="aspect-[8.5/11] w-full rounded-[24px]" />
      </div>
    </>
  );
}
export function PrepBones() {
  return (
    <Busy>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="border-t border-ink/10 py-6 first:border-0 first:pt-0">
          <Line className="w-4/5" />
          <Skeleton className="mt-4 h-20 rounded-xl" />
          <Line className="mt-4 w-3/5" />
        </div>
      ))}
    </Busy>
  );
}

export function CalendarSkeleton() {
  return (
    <>
      <HeaderSkeleton search={false} />
      <div className="mx-auto max-w-6xl px-5 pb-20 pt-6 sm:px-8">
        <CalendarBones />
      </div>
    </>
  );
}
export function CalendarBones() {
  return (
    <Busy>
      <div className="flex h-11 items-center gap-2">
        <Line className="mr-auto h-6 w-40" />
        <Skeleton className="h-10 w-36 rounded-full" />
      </div>
      <div className="mt-4 grid grid-cols-7 overflow-hidden rounded-2xl shadow-card max-lg:hidden">
        {Array.from({ length: 35 }, (_, i) => (
          <div key={i} className={`h-28 border-ink/10 p-2 ${i % 7 ? "border-l" : ""} ${i > 6 ? "border-t" : ""}`}>
            <Skeleton className="size-6 rounded-full" />
            {i % 9 === 4 && <Skeleton className="mt-2 h-10 rounded-lg" />}
          </div>
        ))}
      </div>
      <div className="mt-4 grid gap-5 lg:hidden">
        {[2, 1, 1].map((n, i) => (
          <div key={i} className="grid grid-cols-[3rem_minmax(0,1fr)] gap-3">
            <Skeleton className="size-11 rounded-xl" />
            <div className="grid gap-2">
              {Array.from({ length: n }, (_, k) => (
                <Skeleton key={k} className="h-16 rounded-2xl" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </Busy>
  );
}

// /settings/experience under its header: each kind's name and Add button, and its entries in a card beside them
export function ExperienceSkeleton() {
  return (
    <Busy className="pt-9">
      {[2, 1, 1].map((n, i) => (
        <div key={i} className="grid grid-cols-1 gap-x-10 gap-y-3 border-t border-ink/10 py-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:py-8">
          <div className="flex items-center justify-between gap-3 lg:flex-col lg:items-start lg:justify-start">
            <Line className="h-5 w-28" />
            <Skeleton className="h-9 w-28 rounded-full" />
          </div>
          <div className="divide-y divide-ink/10 rounded-2xl bg-surface shadow-card">
            {Array.from({ length: n }, (_, k) => (
              <div key={k} className="flex items-center gap-4 px-4 py-4">
                <div className="flex-1">
                  <Line className="w-1/2" />
                  <Line className="mt-2 h-3 w-1/4" />
                </div>
                <Line className="h-3 w-20" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </Busy>
  );
}

// labelled fields, as the profile form has them
export function FormSkeleton({ fields = 5 }: { fields?: number }) {
  return (
    <Busy className="flex flex-col gap-6">
      {Array.from({ length: fields }, (_, i) => (
        <div key={i}>
          <Line className="h-3 w-24" />
          <Skeleton className="mt-2 h-12 rounded-2xl" />
        </div>
      ))}
      <Skeleton className="h-11 w-36 rounded-full" />
    </Busy>
  );
}

// /settings/profile: the photo card beside a form of paired fields
export function ProfileSkeleton() {
  return (
    <Busy className="grid grid-cols-1 gap-10 xl:grid-cols-[15rem_minmax(0,1fr)] xl:gap-12">
      <Skeleton className="h-44 rounded-2xl xl:h-80" />
      <div className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className={i > 1 && i < 5 ? "sm:col-span-2" : ""}>
            <Line className="h-3 w-24" />
            <Skeleton className="mt-2 h-12 rounded-2xl" />
          </div>
        ))}
        <Skeleton className="h-11 w-36 rounded-full" />
      </div>
    </Busy>
  );
}

// /settings: a title, then the page's form or list
export function SettingsSkeleton() {
  return (
    <>
      {/* the page's title, left-aligned (settings/frame.tsx, SettingsHeader), then its form */}
      <div className="px-5 pb-6 pt-6 sm:px-8 lg:px-10 lg:pt-12">
        <Skeleton className="h-9 w-56 rounded-full" />
        <Line className="mt-3 h-3.5 w-72 max-w-full" />
      </div>
      <div className="max-w-3xl px-5 pb-24 sm:px-8 lg:px-10">
        <FormSkeleton />
      </div>
    </>
  );
}


// An onboarding step: a question, its answer and the button; inside the card the layout already draws.
export function StepSkeleton() {
  return (
    <Busy className="flex flex-1 flex-col">
      <Skeleton className="mt-10 h-9 w-3/4 rounded-full" />
      <Line className="mt-4 w-full" />
      <Line className="mt-2 w-2/3" />
      <Skeleton className="mt-8 h-40 rounded-card" />
      <Skeleton className="mt-auto h-12 rounded-full" />
    </Busy>
  );
}


// ---- the public site ---------------------------------------------------------------------------------------------

// the floating glass nav pill of the landing (its own page draws it, so its loading screen draws it too)
export function NavSkeleton() {
  return (
    <div className="fixed inset-x-0 top-3 z-40 px-3 sm:top-4">
      <div className="glass mx-auto flex h-14 max-w-5xl items-center gap-3 rounded-full pl-4 pr-2">
        <span className="inline-flex items-center gap-2">
          <Mark className="h-6 w-auto" />
          <span className={`${serif} text-[22px] leading-none`}>Rayume</span>
        </span>
        <div className="ml-8 flex gap-6 max-lg:hidden">
          {["w-16", "w-20", "w-14", "w-16"].map((w, i) => (
            <Line key={i} className={`h-3 ${w}`} />
          ))}
        </div>
        <Skeleton className="ml-auto h-9 w-20 rounded-full max-sm:hidden" />
        <Skeleton className="h-10 w-32 rounded-full max-sm:ml-auto" />
      </div>
    </div>
  );
}

// The landing's hero: the headline, lead and buttons on the left, the product window on the right.
export function LandingSkeleton() {
  return (
    <Busy className="min-h-dvh bg-paper">
      <NavSkeleton />
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-5 pb-24 pt-28 sm:px-8 sm:pt-36 lg:grid-cols-12 lg:gap-8 lg:pt-44">
        <div className="lg:col-span-5">
          <Skeleton className="h-12 w-full rounded-full sm:h-14" />
          <Skeleton className="mt-3 h-12 w-11/12 rounded-full sm:h-14" />
          <Skeleton className="mt-3 h-12 w-2/3 rounded-full sm:h-14" />
          <Line className="mt-8 w-full max-w-md" />
          <Line className="mt-2.5 w-4/5 max-w-sm" />
          <div className="mt-9 flex gap-3">
            <Skeleton className="h-12 w-40 rounded-full" />
            <Skeleton className="h-12 w-32 rounded-full" />
          </div>
        </div>
        {/* the product window: its bar, then the sheet beside a chat column */}
        <div className="overflow-hidden rounded-[20px] bg-surface shadow-float lg:col-span-7">
          <div className="flex h-11 items-center gap-1.5 border-b border-ink/10 px-4">
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-2.5 rounded-full bg-ink/10" />
            ))}
            <Line className="ml-4 h-3 w-40" />
          </div>
          <div className="grid grid-cols-1 gap-4 bg-paper/60 p-4 sm:grid-cols-[minmax(0,1fr)_12rem] sm:p-6">
            <div className="aspect-[8.5/11] rounded-md bg-surface p-[7%] shadow-card max-sm:max-h-80">
              <Line className="mx-auto h-3 w-1/2" />
              <Line className="mx-auto mt-2 h-2 w-3/4" />
              {[0, 1, 2].map((k) => (
                <div key={k} className="mt-6 space-y-2">
                  <Line className="h-2.5 w-1/3" />
                  <Line className="h-2 w-full" />
                  <Line className="h-2 w-11/12" />
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-2.5 max-sm:hidden">
              <Skeleton className="h-14 rounded-2xl" />
              <Skeleton className="ml-6 h-10 rounded-2xl" />
              <Skeleton className="h-20 rounded-2xl" />
              <Skeleton className="mt-auto h-10 rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </Busy>
  );
}

// a page title and its lede, left-aligned in the marketing column
function TitleSkeleton() {
  return (
    <>
      <Skeleton className="h-12 w-2/3 max-w-xl rounded-full" />
      <Line className="mt-6 w-full max-w-lg" />
      <Line className="mt-2 w-1/2 max-w-sm" />
    </>
  );
}


// /templates/[id]: the back link and the detail frame
export function TemplateSkeleton() {
  return (
    <Busy className="mx-auto max-w-7xl px-5 pb-20 pt-8 sm:px-8">
      <Line className="w-28" />
      <div className="mt-6 grid gap-6 rounded-card p-4 ring-1 ring-ink/10 sm:p-6 lg:h-[calc(100vh-10rem)] lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Skeleton className="aspect-[8.5/11] h-full max-h-full w-full justify-self-center rounded-sm lg:w-auto" />
        <div>
          <Skeleton className="h-9 w-2/3 rounded-full" />
          <Line className="mt-5 w-full" />
          <Line className="mt-2 w-4/5" />
          <Skeleton className="mt-8 h-12 w-full rounded-full" />
        </div>
      </div>
    </Busy>
  );
}

// Resources, legal and the articles: the title across the page, then a contents column beside the text, from lg.
export function ArticleSkeleton() {
  return (
    <Busy className="mx-auto max-w-7xl px-5 pb-20 pt-8 sm:px-8 lg:pt-12">
      <div className="max-w-[64rem]">
        <TitleSkeleton />
      </div>
      <div className="mt-12 grid grid-cols-1 gap-16 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <div className="flex flex-col gap-3 max-lg:hidden">
          {["w-40", "w-32", "w-36", "w-28", "w-34"].map((w) => (
            <Line key={w} className={`h-3 ${w}`} />
          ))}
        </div>
        <div className="min-w-0 max-w-[41rem]">
          {[0, 1, 2].map((p) => (
            <div key={p} className="mt-10 flex flex-col gap-2.5 first:mt-0">
              <Line className="w-full" />
              <Line className="w-full" />
              <Line className="w-11/12" />
              <Line className="w-3/5" />
            </div>
          ))}
        </div>
      </div>
    </Busy>
  );
}

// About and contact: a title, a lede and two blocks
export function PageSkeleton() {
  return (
    <Busy className="mx-auto max-w-7xl px-5 pb-20 pt-8 sm:px-8 lg:pt-12">
      <TitleSkeleton />
      <div className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-2">
        <Skeleton className="h-48 rounded-card" />
        <Skeleton className="h-48 rounded-card" />
      </div>
    </Busy>
  );
}


// Pricing: the sky with a title and the month picker, then three plans
export function PricingSkeleton() {
  return (
    <Busy>
      <div className="flex flex-col items-center bg-[linear-gradient(to_bottom,var(--color-water-top)_8%,var(--color-paper)_100%)] px-5 pb-6 pt-24 lg:pt-26">
        <Skeleton className="h-14 w-full max-w-3xl rounded-full" />
        <Line className="mt-4 w-full max-w-2xl" />
        <Skeleton className="mt-[clamp(7.5rem,100svh-31rem,18rem)] h-13 w-full max-w-4xl rounded-full" />
        <Skeleton className="mt-12 h-20 w-full max-w-4xl rounded-[20px] lg:hidden" />
        <Line className="mt-4 w-full max-w-lg max-lg:hidden" />
      </div>
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-5 pb-20 sm:px-8 lg:grid-cols-3 lg:gap-5">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[43rem] rounded-[30px]" />
        ))}
      </div>
    </Busy>
  );
}
