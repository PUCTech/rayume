"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { ease } from "@/components/site";
import { useSteps } from "../(home)/kit";

const files = ["jake", "awesome", "altacv", "modern", "cv-harvard-like"];
const spots = [
  { x: "0%", y: 0, rotate: 0, scale: 1 },
  { x: "46%", y: 26, rotate: 6, scale: 0.9 },
  { x: "82%", y: 66, rotate: 12, scale: 0.8 },
  { x: "-82%", y: 66, rotate: -12, scale: 0.8 },
  { x: "-46%", y: 26, rotate: -6, scale: 0.9 },
];

export function Fan() {
  const { ref, still, step } = useSteps<HTMLDivElement>(files.map(() => 2200), 0);
  return (
    <div ref={ref} aria-hidden data-theme="light" className="pointer-events-none relative h-full">
      {files.map((file, i) => {
        const at = (i - step + files.length) % files.length;
        return (
          <motion.div
            key={file}
            initial={false}
            animate={{ ...spots[at], zIndex: at === 0 ? 5 : at === 1 || at === 4 ? 4 : 3 }}
            transition={still ? { duration: 0 } : { duration: 0.8, ease, zIndex: { duration: 0, delay: 0.25 } }}
            className="absolute inset-x-0 top-6 mx-auto aspect-[1000/1295] w-[13rem] origin-bottom md:w-[11rem] overflow-hidden rounded-[5px] bg-white shadow-float lg:w-[17rem]"
          >
            <Image src={`/resumes/${file}.png`} alt="" fill sizes="272px" className="object-cover object-top" />
          </motion.div>
        );
      })}
    </div>
  );
}
