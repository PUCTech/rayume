import Image from "next/image";
import { Tilt } from "../tilt";
import { getLang } from "../../server-lang";

// Who builds Rayume, from each member's LinkedIn (December 2026), shortened and in English. Logos are LinkedIn's,
// saved in public/companies/ since its links expire. Update by hand when someone's profile changes.
type Stop = { place: string; logo: string; role: string; years: string };
type Member = { name: string; photo: string; linkedin: string; github: string; stops: Stop[] };

const puc = (years: string): Stop => ({ place: "PUC-SP", logo: "puc-sp", role: "Computer Science", years });

const team: Member[] = [
  {
    name: "Raul Kolaric",
    photo: "raulkolaric",
    linkedin: "raulkolaric",
    github: "raulkolaric",
    stops: [
      { place: "Microsoft", logo: "microsoft", role: "Program Management & AI Intern", years: "2026–now" },
      { place: "PUC TECH", logo: "puctech", role: "Commercial Director", years: "2025–now" },
      { place: "Mapari", logo: "mapari", role: "Co-founder, software engineer", years: "2024–2026" },
      puc("2025–2028"),
    ],
  },
  {
    name: "Lorenzo Cunha",
    photo: "Lo-cunha",
    linkedin: "lorenzo-cunha-032a9a3a7",
    github: "Lo-cunha",
    stops: [
      { place: "Peacore", logo: "peacore", role: "Software Development Intern", years: "2026–now" },
      { place: "PUC TECH", logo: "puctech", role: "Member", years: "2026–now" },
      puc("2026–now"),
    ],
  },
  {
    name: "Thierry Nadjarian",
    photo: "ThieNadjarian",
    linkedin: "thierry-nadjarian-a33a4a347",
    github: "ThieNadjarian",
    stops: [
      { place: "Elitte Tecnologia", logo: "elitte", role: "IT Support Intern", years: "2026–now" },
      { place: "PUC TECH", logo: "puctech", role: "Member", years: "2026–now" },
      // his profile lists the school without a course
      { place: "PUC-SP", logo: "puc-sp", role: "Undergraduate", years: "2025–2029" },
    ],
  },
];

// Simple Icons (CC0), as on the sign-in buttons, in one colour here
const icons = {
  LinkedIn:
    "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
  GitHub:
    "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12",
};

// the roles in Portuguese, worded so they don't assume anyone's gender
const pt: Record<string, string> = {
  "Computer Science": "Ciência da Computação",
  "Program Management & AI Intern": "Estágio em Program Management e IA",
  "Commercial Director": "Diretoria Comercial",
  "Co-founder, software engineer": "Cofundação, engenharia de software",
  "Software Development Intern": "Estágio em Desenvolvimento de Software",
  Member: "Integrante",
  "IT Support Intern": "Estágio em Suporte de TI",
  Undergraduate: "Graduação",
};

export async function Team({ serif }: { serif: string }) {
  const lang = await getLang();
  const role = (r: string) => (lang === "en" ? r : (pt[r] ?? r));
  return (
    // light tokens: the ink panel stays ink in dark mode, as on the landing's closing panel
    <section
      id="team"
      aria-labelledby="team-title"
      data-theme="light"
      className="relative mt-28 scroll-mt-28 overflow-hidden rounded-[36px] bg-ink px-4 py-16 text-white sm:px-8 sm:py-20 lg:mt-36 lg:px-12"
    >
      {/* the colour the glass cards bend */}
      <div aria-hidden className="pointer-events-none absolute -bottom-1/2 left-1/2 size-[40rem] -translate-x-1/2 rounded-full bg-accent/35 blur-[120px]" />

      <h2 id="team-title" className={`${serif} relative text-[clamp(2.4rem,5vw,3.6rem)] leading-[1] tracking-[-0.03em]`}>
        {lang === "en" ? "More about ourselves" : "Um pouco mais sobre nós"}
      </h2>

      <ul className="relative mt-10 grid grid-cols-1 gap-6 lg:mt-12 lg:grid-cols-3 lg:gap-8">
        {team.map((m) => (
          <li key={m.github}>
            {/* leans toward the pointer, with a light following it across the glass (letter.css) */}
            <Tilt className="team-card glass glass-dark glass-prism flex h-full flex-col rounded-[28px] p-6 sm:p-7">
              <span aria-hidden className="team-sheen pointer-events-none absolute inset-0 rounded-[inherit]" />
              <div className="flex items-center gap-4">
                <Image
                  src={`/team/${m.photo}.jpg`}
                  alt=""
                  width={128}
                  height={128}
                  className="size-16 shrink-0 rounded-2xl object-cover ring-1 ring-white/20"
                />
                <h3 className={`${serif} text-[26px] leading-[1.05] tracking-[-0.01em]`}>{m.name}</h3>
              </div>

              {/* a timeline: the logos are the stops, a hairline joins them */}
              <ol className="relative mt-8 grid gap-5">
                <span aria-hidden className="absolute bottom-5 left-[17px] top-5 w-px bg-white/15" />
                {m.stops.map((s) => (
                  <li key={s.place + s.role} className="relative flex items-center gap-3.5">
                    <Image
                      src={`/companies/${s.logo}.jpg`}
                      alt=""
                      width={72}
                      height={72}
                      className="size-9 shrink-0 rounded-xl object-cover ring-2 ring-ink"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-baseline justify-between gap-3">
                        <span className="truncate font-medium">{s.place}</span>
                        <span className="shrink-0 text-xs tabular-nums text-white/55">{s.years}</span>
                      </p>
                      <p className="truncate text-sm text-white/70">{role(s.role)}</p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="mt-auto flex gap-2 pt-8">
                {(["LinkedIn", "GitHub"] as const).map((k) => (
                  <a
                    key={k}
                    href={k === "LinkedIn" ? `https://www.linkedin.com/in/${m.linkedin}/` : `https://github.com/${m.github}`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white/8 px-4 text-sm font-medium text-white/85 ring-1 ring-white/15 transition hover:bg-white/15 hover:text-white focus-visible:outline-white"
                  >
                    <svg aria-hidden viewBox="0 0 24 24" fill="currentColor" className="size-4">
                      <path d={icons[k]} />
                    </svg>
                    {k}
                    <span className="sr-only">: {m.name}</span>
                  </a>
                ))}
              </div>
            </Tilt>
          </li>
        ))}
      </ul>
    </section>
  );
}
