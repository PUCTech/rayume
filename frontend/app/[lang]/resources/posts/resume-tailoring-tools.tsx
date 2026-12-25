import Link from "next/link";
import type { Article } from "../content";
import { Cite } from "../parts";

export const post: Article = {
  slug: "resume-tailoring-tools",
  title: "Seven tools that tailor your resume to a job",
  description: "What Teal, Huntr, Rezi, Jobscan, Kickresume, Enhancv and Rayume do with a job posting, what each costs, and when to pick which.",
  updated: "2026-12-25",
  minutes: 3,
  author: "The Rayume team",
  sections: [
    {
      id: "short-answer",
      title: "The short answer",
      body: (
        <>
          <p>
            We make Rayume, one of the seven, so read this knowing that. We took prices and limits from each company’s own pages on December 25, 2026, not from other
            comparisons, which are often out of date. We didn’t test how well the other six write.
          </p>
          <ul>
            <li>
              <strong>You track many jobs and want to pay nothing:</strong> Teal.
            </li>
            <li>
              <strong>You want every rewrite explained, and will pay monthly:</strong> Huntr.
            </li>
            <li>
              <strong>You hate subscriptions:</strong> Rezi, for its one-time price.
            </li>
            <li>
              <strong>You wrote the resume yourself and want it checked:</strong> Jobscan.
            </li>
            <li>
              <strong>You’re a student and want design options:</strong> Kickresume.
            </li>
            <li>
              <strong>You care most about how it looks:</strong> Enhancv.
            </li>
            <li>
              <strong>You’re a student or junior developer and want LaTeX:</strong> Rayume.
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "prices",
      title: "What each one costs",
      body: (
        <>
          <table>
            <thead>
              <tr>
                <th>Tool</th>
                <th>Free</th>
                <th>Paid</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Teal</td>
                <td>
                  Unlimited resumes and jobs, 5 AI bullet credits
                  <Cite n={1} />
                </td>
                <td>$29 for 30 days</td>
              </tr>
              <tr>
                <td>Huntr</td>
                <td>
                  2 tailored resumes, 100 jobs
                  <Cite n={2} />
                </td>
                <td>$40 a month</td>
              </tr>
              <tr>
                <td>Rezi</td>
                <td>
                  1 resume, 3 PDF downloads
                  <Cite n={3} />
                </td>
                <td>$29 a month, or $149 once</td>
              </tr>
              <tr>
                <td>Jobscan</td>
                <td>
                  5 scans a month
                  <Cite n={4} />
                </td>
                <td>$49.95 a month</td>
              </tr>
              <tr>
                <td>Kickresume</td>
                <td>
                  4 templates, unlimited downloads
                  <Cite n={5} />
                </td>
                <td>$19 a month, or $54 a year</td>
              </tr>
              <tr>
                <td>Enhancv</td>
                <td>
                  7 days, with their branding
                  <Cite n={6} />
                </td>
                <td>R$149 for 3 months, as shown in Brazil</td>
              </tr>
              <tr>
                <td>Rayume</td>
                <td>Every feature</td>
                <td>
                  See <Link href="/pricing">pricing</Link>
                </td>
              </tr>
            </tbody>
          </table>
          <p>
            Most of them charge less per month if you pay for longer. Kickresume says its paid plan is free for students and teachers,
            <Cite n={5} /> so check that before paying for anything on this list.
          </p>
        </>
      ),
    },
    {
      id: "each-job",
      title: "What each does with a posting",
      body: (
        <>
          <ul>
            <li>
              <strong>Teal</strong> highlights the posting’s keywords, five of them on the free plan, and writes bullets and summaries with AI credits.
              <Cite n={1} />
            </li>
            <li>
              <strong>Huntr</strong> rewrites the summary, bullets and skills, scores the match, and says why it made each change.
              <Cite n={7} />
            </li>
            <li>
              <strong>Rezi</strong> lists the keywords you’re missing so you can add them. It also works inside Claude and ChatGPT.
              <Cite n={8} />
            </li>
            <li>
              <strong>Jobscan</strong> compares your resume with the posting and gives a match rate. The paid plan rewrites it too.
              <Cite n={4} />
            </li>
            <li>
              <strong>Kickresume</strong> has three strengths of rewriting, from swapping keywords to rebuilding the resume, and a report of what changed.
              <Cite n={9} />
            </li>
            <li>
              <strong>Enhancv</strong> keeps a master resume, rewrites it from the pasted posting and cuts what doesn’t serve the job.
              <Cite n={10} />
            </li>
            <li>
              <strong>Rayume</strong> picks and orders your experience, rewrites a line only when the job gives a reason, and marks each change. Here is{" "}
              <Link href="/docs/tailoring">how it works, with a real example</Link>.
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "not-rayume",
      title: "When Rayume is the wrong pick",
      body: (
        <>
          <p>
            Pick something else if you need a cover letter, a Word file or a form filled in for you. Rayume writes no cover letters, downloads as PDF only, and leaves
            applying to you. It is also built around tech resumes: a designer or a nurse will find better templates elsewhere.
          </p>
          <p>
            Pick it if you’re applying to your first jobs in tech, in English or Portuguese, and want one place that keeps the master resume, the tailored ones and which
            version went where.
          </p>
        </>
      ),
    },
    {
      id: "before-you-send",
      title: "Read it before you send it",
      body: (
        <>
          <p>
            Huntr’s own page shows why. In its sample, “Built backend services for the main product” becomes “Designed distributed payment-processing services handling 50M+
            daily transactions across 12 microservices.”
            <Cite n={7} /> Fine, if those numbers are yours. If a tool hands you a number you never gave it, delete the line.
          </p>
          <p>
            Try two of these with the same posting, and compare what they did to one bullet you know well. Then keep the one whose changes you could defend in an interview.{" "}
            <Link href="/resources/blog/what-tailoring-should-change">What tailoring should and shouldn’t change</Link> has the test we use.
          </p>
        </>
      ),
    },
  ],
  sources: [
    { title: "Teal+ Pricing", publisher: "Teal", url: "https://www.tealhq.com/pricing" },
    { title: "Huntr Pricing Plans: Free and Pro", publisher: "Huntr", url: "https://huntr.co/pricing" },
    { title: "Rezi Pricing", publisher: "Rezi", url: "https://www.rezi.ai/pricing" },
    { title: "Choose your plan", publisher: "Jobscan", url: "https://app.jobscan.co/plan" },
    { title: "Pricing", publisher: "Kickresume", url: "https://www.kickresume.com/en/pricing/" },
    { title: "Pricing", publisher: "Enhancv", url: "https://enhancv.com/pricing/" },
    { title: "Resume Tailor: Tailor Your Resume to Job Description with AI", publisher: "Huntr", url: "https://huntr.co/product/resume-tailor" },
    { title: "AI Resume Builder", publisher: "Rezi", url: "https://www.rezi.ai/" },
    { title: "Tailor Your Resume to a Specific Job With AI", publisher: "Kickresume", url: "https://www.kickresume.com/en/resume-tailoring/" },
    { title: "Tailor Your Resume with AI", publisher: "Enhancv", url: "https://enhancv.com/features/tailor-resume-to-job-description/" },
  ],
};
