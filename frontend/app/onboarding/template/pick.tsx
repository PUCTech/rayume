"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { serif } from "../../resumes/shared";
import { templates } from "../../templates/data";
import { Actions, heading, next as button } from "../shell";
import { readOnboarding, renderable, saveOnboarding } from "../store";

// the ones Rayume can typeset first, then the rest, which can't be picked yet
const listed = [...templates].sort((a, b) => Number(renderable.has(b.file)) - Number(renderable.has(a.file)));

// One template to start in, picked from the gallery's real renders. "Use this template" on /templates arrives with
// it already picked (signup keeps it for here), when it's one Rayume can typeset.
export function Template() {
  const router = useRouter();
  const [picked, setPicked] = useState(() => readOnboarding().template);
  const next = () => {
    saveOnboarding({ template: picked });
    router.push("/onboarding/refine");
  };

  return (
    <div className="flex flex-1 flex-col">
      <h1 className={`${serif} ${heading}`}>Pick a look</h1>
      <p className="mt-3 text-ink/65">Both read cleanly to an ATS. You can switch any time.</p>
      <fieldset className="mt-7">
        <legend className="sr-only">Template</legend>
        <div className="grid grid-cols-2 gap-x-4 gap-y-5">
          {listed.map((t) => {
            const on = picked === t.file;
            const soon = !renderable.has(t.file);
            return (
              <label key={t.file} className={`group ${soon ? "cursor-not-allowed opacity-55" : "cursor-pointer"}`}>
                <input type="radio" name="template" value={t.file} checked={on} disabled={soon} onChange={() => setPicked(t.file)} className="peer sr-only" />
                <span
                  className={`relative block aspect-[8.5/11] overflow-hidden rounded-xl bg-white shadow-[0_1px_2px_rgb(22_27_34/0.08),0_12px_32px_-16px_rgb(22_27_34/0.3)] transition peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-accent-text ${on ? "ring-2 ring-accent-deep" : soon ? "ring-1 ring-ink/10" : "ring-1 ring-ink/10 group-hover:ring-ink/25"}`}
                >
                  <Image src={`/resumes/${t.file}.png`} alt="" fill draggable={false} sizes="(min-width: 1024px) 190px, 45vw" className="object-cover" />
                  {on && (
                    <span className="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-accent-deep text-white">
                      <Check aria-hidden className="size-3.5" strokeWidth={3} />
                    </span>
                  )}
                </span>
                <span className="mt-2 block text-sm font-medium">{t.name}</span>
                <span className="block text-xs text-ink/55">
                  {t.layout}, {t.color.toLowerCase()}
                </span>
                {soon && <span className="mt-0.5 block text-xs font-medium text-ink/70">Coming soon</span>}
              </label>
            );
          })}
        </div>
      </fieldset>
      <Actions back="/onboarding/about">
        <button type="button" onClick={next} className={button}>
          Continue
        </button>
      </Actions>
    </div>
  );
}
