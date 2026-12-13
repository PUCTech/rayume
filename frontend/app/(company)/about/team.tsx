import Image from "next/image";

// Who builds Rayume, from each member's LinkedIn (December 2026), in English. Logos are LinkedIn's, saved in
// public/companies/ since its links expire. Update by hand when someone's profile changes.
type Role = { title: string; dates: string; note?: string };
type Place = { name: string; logo: string; roles: Role[] };
type Member = { name: string; photo: string; school: string; linkedin: string; github: string; places: Place[] };

const team: Member[] = [
  {
    name: "Raul Kolaric",
    photo: "raulkolaric",
    school: "Computer Science, PUC-SP, 2025 to 2028",
    linkedin: "raulkolaric",
    github: "raulkolaric",
    places: [
      {
        name: "Microsoft",
        logo: "microsoft",
        roles: [{ title: "Business Program Management & AI Solutions Intern", dates: "Sep 2026 to now", note: "International Government Affairs, CELA LatAm." }],
      },
      {
        name: "PUC TECH",
        logo: "puctech",
        roles: [
          { title: "Commercial Director", dates: "Apr 2026 to now" },
          { title: "Member", dates: "Jan to Apr 2026" },
          { title: "Trainee", dates: "Jul to Dec 2025", note: "Full-stack and data architecture in Next.js, PostgreSQL and AWS." },
        ],
      },
      {
        name: "Up.p",
        logo: "upp",
        roles: [{ title: "Product Management Intern", dates: "May to Jul 2026", note: "A payroll-loan fintech: Scrum, Figma and QA for its chatbot." }],
      },
      {
        name: "Mapari",
        logo: "mapari",
        roles: [{ title: "Co-founder and software engineer", dates: "Jan 2024 to Feb 2026", note: "A live map of São Paulo's events and bars, serving 80,000+ requests a day." }],
      },
    ],
  },
  {
    name: "Lorenzo Cunha",
    photo: "Lo-cunha",
    school: "Computer Science, PUC-SP, from 2026",
    linkedin: "lorenzo-cunha-032a9a3a7",
    github: "Lo-cunha",
    places: [
      { name: "Peacore", logo: "peacore", roles: [{ title: "Software Development Intern", dates: "Jul 2026 to now" }] },
      {
        name: "PUC TECH",
        logo: "puctech",
        roles: [
          { title: "Member", dates: "Oct 2026 to now" },
          { title: "Trainee", dates: "Apr to Oct 2026" },
        ],
      },
    ],
  },
  {
    name: "Thierry Nadjarian",
    photo: "ThieNadjarian",
    school: "PUC-SP, 2025 to 2029",
    linkedin: "thierry-nadjarian-a33a4a347",
    github: "ThieNadjarian",
    places: [
      {
        name: "Elitte Tecnologia",
        logo: "elitte",
        roles: [{ title: "IT Support Intern", dates: "Mar 2026 to now", note: "Hardware, networks and Microsoft 365, on site and remote." }],
      },
      { name: "Hamburgada do Bem", logo: "hamburgada", roles: [{ title: "Volunteer", dates: "Oct 2025", note: "Food logistics for a children's charity event." }] },
    ],
  },
];

const pill =
  "inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium text-ink/75 ring-1 ring-ink/10 transition hover:text-accent-text hover:ring-accent-text/40";

export function Team({ serif }: { serif: string }) {
  return (
    <section id="team" aria-labelledby="team-title" className="relative mt-28 scroll-mt-28 lg:mt-36">
      <h2 id="team-title" className={`${serif} text-[clamp(2.2rem,5vw,3.4rem)] leading-[1.02] tracking-[-0.03em]`}>
        The team
      </h2>
      <ul className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-3">
        {team.map((m) => (
          <li key={m.github} className="flex flex-col rounded-[28px] bg-surface p-6 shadow-[0_16px_40px_-28px_rgb(22_27_34/0.45)] ring-1 ring-ink/5 sm:p-7">
            <div className="flex items-center gap-4">
              <Image src={`/team/${m.photo}.jpg`} alt="" width={112} height={112} className="size-14 shrink-0 rounded-full object-cover" />
              <div className="min-w-0">
                <h3 className={`${serif} text-2xl leading-tight`}>{m.name}</h3>
                <p className="mt-0.5 text-sm text-ink/60">{m.school}</p>
              </div>
            </div>

            <ol className="mt-7 grid gap-6">
              {m.places.map((p) => (
                <li key={p.name} className="flex gap-3.5">
                  <Image src={`/companies/${p.logo}.jpg`} alt="" width={80} height={80} className="size-10 shrink-0 rounded-xl object-cover ring-1 ring-ink/5" />
                  <div className="min-w-0">
                    <p className="font-medium leading-snug">{p.name}</p>
                    {/* several roles at one place read as a line down the side, newest first */}
                    <ol className={p.roles.length > 1 ? "mt-1.5 grid gap-2.5 border-l border-ink/10 pl-3.5" : "mt-0.5"}>
                      {p.roles.map((r) => (
                        <li key={r.title + r.dates} className="text-sm leading-snug">
                          <span className="text-ink/85">{r.title}</span>
                          <span className="block text-ink/55">{r.dates}</span>
                          {r.note && <span className="mt-1 block text-ink/65">{r.note}</span>}
                        </li>
                      ))}
                    </ol>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-auto flex gap-2 pt-7">
              <a href={`https://www.linkedin.com/in/${m.linkedin}/`} className={pill}>
                LinkedIn<span className="sr-only">: {m.name}</span>
              </a>
              <a href={`https://github.com/${m.github}`} className={pill}>
                GitHub<span className="sr-only">: {m.name}</span>
              </a>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
