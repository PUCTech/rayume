import Link from "next/link";
import { LegalDoc, Table, type Section } from "../doc";
import { getLang } from "../../server-lang";
import { shareIn } from "../../share";
import * as pt from "./pt-BR";
import { legal } from "../info";

export const generateMetadata = shareIn({
  en: ["Privacy Policy · Rayume", "What Rayume collects, why, who processes it, how long it is kept and your privacy rights."],
  "pt-BR": ["Política de Privacidade · Rayume", "O que o Rayume coleta, com base em quê, quem processa os dados, por quanto tempo guarda e seus direitos pela LGPD."],
});

const mail = <a href={`mailto:${legal.email}`}>{legal.email}</a>;

const sections: Section[] = [
  {
    id: "who",
    title: "Who we are",
    body: (
      <>
        <p>
          Rayume is operated by {legal.controller} (&ldquo;Rayume&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;). We are responsible for
          the personal information described here: we decide why and how it is processed.
        </p>
        <p>
          <strong>Privacy contact.</strong> To ask what we hold about you, correct it, get a copy, have it erased or complain, write to {mail}. {legal.owner} reads and
          answers it.
        </p>
        <p>
          This policy covers the Rayume website, web app, API and browser extension (the &ldquo;Service&rdquo;). It does not cover
          third-party sites you visit, including job boards you use the extension on, GitHub, Google or LinkedIn when you use them to sign in, or
          AI apps you connect to Rayume.
        </p>
      </>
    ),
  },
  {
    id: "collect",
    title: "What we collect",
    body: (
      <>
        <p>We only collect what we need to build, tailor and export your resumes, keep your account secure and run the Service.</p>
        <Table
          head={["Category", "What it includes", "Where it comes from"]}
          rows={[
            ["Account", "Name, email address, username, password (stored only as a one-way hash), language preference", "You"],
            ["Passkeys, if you create one", "Its public key, which can check a sign-in but can't make one, the browser it was created in and when it was last used. We never receive your fingerprint, your face or your screen lock", "Your device, when you create it"],
            [
              "Sign-in with GitHub, Google or LinkedIn",
              "Your account ID at that provider, and the name, email and profile picture it shares with us",
              "The provider, when you choose to sign in with it",
            ],
            [
              "Profile",
              "Profession, summary, skills and the languages you speak, phone number, location, links (for example LinkedIn or a portfolio), profile picture, where you are in your career and the role you want, all optional",
              "You",
            ],
            [
              "Career content",
              "What you write about your experience, education, projects and skills; the text of a CV or Lattes you import (the file is read in your browser, and only its text is sent; a Lattes file's CPF, parents' names and lists of teammates stay on your device); the structured version our AI produces from it; your resumes and every saved version of them; your chats with Rayume's AI, on the home page and in the editor (you can delete the home page's ones); the PDFs and previews we compile",
              "You, and our processing of what you provide",
            ],
            [
              "GitHub projects",
              "When you ask us to import them: the public repositories of the username you type and others' public ones with that username's commits (name, description, dates, languages, README), those commits (messages, dates and the lines they changed), some of the code files and how many commits each contributor made. We read them to write the entries we show you, and keep only the ones you add",
              "GitHub",
            ],
            [
              "Job postings",
              "Title, company, link and description of jobs you save, what they ask for and whether your resume shows it, where each application stands, and the interview sheet you ask for. The title, company and description of the job you open are sent to score how well your resume fits it, when you open the extension on that job or, with the extension's job page button on, when you open a LinkedIn job; that score is kept in your browser, and the job is not stored on our servers unless you save it",
              "You, or the browser extension when you choose to capture a page",
            ],
            [
              "Calendar",
              "The interviews, follow-ups and dates you add to a saved job: type, day and time, place or link, and your note. If you turn on your private calendar address, we store it only as a hash",
              "You",
            ],
            [
              "News about your applications",
              "What an AI app you connect tells us happened to a saved job, such as a reply, an interview or a rejection: the type, the day, the sentence or two the app wrote and the date that came with it; when it last looked; and a hash of the email's id, so the same one isn't counted twice. We have no access to your email, and we ask the app never to send us a message",
              "The AI app you connect, when you ask it to",
            ],
            [
              "Security and usage records",
              "Sign-in and account events, the IP address they came from, the browser, operating system and country of each signed-in device (shown to you under Account and data), a record of each AI request (model, size, time, success) and errors",
              "Collected automatically when you use the Service",
            ],
            [
              "Feature usage",
              "Which of the Service's features you use and when, such as saving a job, adding a line our AI suggested or downloading a resume, whether you used the site, the browser extension or a connected app, and the site you came to us from when you signed up. Never what you write, or a job's title or company",
              "Collected as you use the Service, unless you turn it off in Settings, Account and data. Accounts made before this policy covered it are asked first",
            ],
            [
              "Connected apps",
              "The AI apps you connect to your account (such as Claude or ChatGPT) or the API tokens you create: their name, when they were last used, and the token itself, stored only as a hash",
              "You, when you connect an app in Settings or from the app itself",
            ],
            [
              "Payments",
              "If you buy a paid plan: which plan and for how many months, the amount and its currency, the date, whether it was paid, refunded or contested, and Stripe's reference for it. You type your card or Pix details on Stripe's own page, and they never reach us. We give Stripe your email address and what you are buying",
              "You, when you buy a plan, and Stripe",
            ],
            [
              "Questions in the site's FAQ",
              "The question you type in the box at the end of the FAQ, sent to our AI provider to answer it and not stored, and your IP address, kept for up to two days to limit how many questions each visitor asks",
              "You, when you ask; no account needed",
            ],
            ["Session cookies", "A sign-in session token, a short-lived sign-in check and your language, all described in the Cookie Policy", "Set by the Service"],
            [
              "Site visits",
              "The pages viewed, where the visit came from, the browser, operating system, device type and country, and how fast each page loaded, counted in aggregate by Vercel Web Analytics and Speed Insights without cookies",
              "Collected automatically when you visit the site",
            ],
          ]}
        />
        <h3>What we don&apos;t collect</h3>
        <ul>
          <li>We don&apos;t use advertising, analytics or tracking cookies, and we don&apos;t build advertising profiles.</li>
          <li>We never see or store card numbers or bank details, and we don&apos;t ask for a tax number. Stripe takes the payments for paid plans.</li>
          <li>
            We don&apos;t ask for sensitive personal information, such as health, religion, racial or ethnic origin, sexual orientation,
            immigration status or biometric data. Resumes rarely need it, so please don&apos;t include it. If you choose to, it is processed only to produce the
            resume you asked for.
          </li>
          <li>We never read your email. An AI app you connect may, with the access you gave that app, not through us.</li>
          <li>Our security logs never contain your passwords, tokens or the content of your resumes and job postings.</li>
        </ul>
      </>
    ),
  },
  {
    id: "use",
    title: "How we use it",
    body: (
      <>
        <p>This is what we do with your information, and what each use needs:</p>
        <Table
          head={["Purpose", "Information used"]}
          rows={[
            ["Create and run your account, including sign-in with GitHub, Google or LinkedIn", "Account, sign-in, session cookies"],
            [
              "Write, structure and tailor your resume content with AI, compile it in LaTeX and keep its version history",
              "Profile, career content, job postings",
            ],
            ["Keep your calendar of interviews and dates, and send it to the calendar app you choose", "Calendar, job postings"],
            ["Remind you of what's due: in the site for everyone, and by email on a paid plan, until you turn the emails off", "Calendar, job postings, your email address"],
            ["Do what you ask through an AI app you connect", "Profile, career content, job postings, calendar, news about your applications, connected apps"],
            ["Take the payment for a plan you buy, give you that plan, refund you, and keep the records tax law asks for", "Payments, your email address"],
            ["Choose the currency and prices you see", "The country you visit from, worked out from your IP address on each visit and not stored"],
            ["Answer questions asked in the site's FAQ, and limit how many each visitor asks", "Questions in the site's FAQ"],
            ["Show your public profile, if you fill it in", "Username, name, profession, summary, picture, links"],
            [
              "Keep the Service and your account secure: detect stolen sessions, abuse and failed sign-ins",
              "Security and usage records, session cookies",
            ],
            ["Fix bugs and keep AI costs and quality under control", "Security and usage records (never your content)"],
            ["See which pages people use and how fast they load, to improve the site", "Site visits"],
            [
              "See which features help people, how often AI suggestions are kept and whether applications get answers, to improve the Service",
              "Feature usage, where each application stands, the skills your saved jobs ask for, your career stage, security and usage records. We look at totals, not at individual people",
            ],
            ["Answer you when you contact us", "Your message and contact details"],
            ["Comply with the law and respond to valid legal requests", "Whatever the request lawfully requires"],
          ]}
        />
        <p>
          We use the minimum information each purpose needs. We don&apos;t use your career content to market to you, we don&apos;t sell
          it, and we don&apos;t use it to train AI models.
        </p>
      </>
    ),
  },
  {
    id: "ai",
    title: "How AI is used",
    body: (
      <>
        <p>
          Rayume uses large language models, reached through OpenRouter, to read a CV you import, rewrite your experience, tailor your resume
          to a job posting, write resume lines from what you tell it in the home page&apos;s chat, make the changes you ask for in the editor&apos;s chat, translate your resume and experience between English and Portuguese, answer questions in the site&apos;s FAQ, score how
          well your resume fits a saved job, and write the interview sheet you ask for from the job and your entries, never from your notes. When you ask for one of these, we send the text needed for that request (for example one
          experience entry, or your entries plus a job description) to OpenRouter, which passes it to the company that runs the model, such
          as Anthropic. The result comes back structured, and we validate it before storing it in your account.
        </p>
        <p>
          So that the home page&apos;s chat can answer about your own case, each message goes with the last 30 messages of that chat, your first name, profile and
          experience, and your saved jobs: title, company, stage, fit, the skills your resume doesn&apos;t show yet, the dates in your calendar, and the posting of the job
          you&apos;re talking about. Never your notes, nor the email and phone on your profile.
        </p>
        <p>
          To answer you, the model can search the web. It chooses the words, and only those words, with nothing else about you, go to OpenRouter and to the search provider it
          uses, Exa. We ask the model never to put your name, contacts or anything private in them. Exa handles those words under its own privacy policy. We keep them, and what was found, in your chat until you delete it.
        </p>
        <p>
          When you put a link in a message there, we send its address, and nothing about you, to OpenRouter, which opens the page so that the model can copy out what it
          says. The site you linked to receives that visit from OpenRouter, not from you. A link to GitHub is read from GitHub, as below, and LinkedIn is never opened.
          When you attach a PDF, your browser reads it and sends us its text; an image, or a PDF that is only a picture, is sent as an image. The model receives them with your
          message. We don&apos;t keep the files: what they say, and what the page said, stays in your chat until you delete it.
        </p>
        <p>
          When you dictate with the microphone, your browser turns your voice into text, and some browsers send the audio to their maker to
          do it (Chrome sends it to Google). We receive only the text, once you send it, and never the audio.
        </p>
        <ul>
          <li>
            OpenRouter and the model providers act as our service providers (processors) for these requests. Every request asks OpenRouter
            to use only providers that don&apos;t store it or train on it, so the content of your requests is not used to train or improve
            any model.
          </li>
          <li>
            Nothing Rayume&apos;s AI does produces a legal or similarly significant decision about you: it drafts text that you review, edit
            or discard. You can always change or delete what it wrote, and you can write to us to ask how any result was produced.
          </li>
          <li>AI output can be wrong. Check every line before you send a resume to an employer.</li>
        </ul>
      </>
    ),
  },
  {
    id: "share",
    title: "Who we share it with",
    body: (
      <>
        <p>We don&apos;t sell your personal data, and we don&apos;t share it for cross-context behavioral advertising. We share it only:</p>
        <ul>
          <li>
            <strong>With service providers</strong> that run parts of the Service on our behalf and may only use your data to provide it to
            us: Vercel and Render (hosting), Microsoft Azure (the server that turns your resume into a PDF), Supabase (database), Cloudflare (file storage for your PDFs and pictures, and our domain),
            Resend (sign-in emails, and reminder emails, which name the company, the role and the date), Google (the inbox that gets what you write to us), and OpenRouter with the model providers it routes to (AI) and Exa (web searches in the chat). They are bound by contract to protect it.
          </li>
          <li>
            <strong>With Stripe</strong>, when you buy a paid plan: your email address and what you are buying. Stripe also collects your payment details itself, to take the
            payment, prevent fraud and meet its own legal duties, under the <a href="https://stripe.com/privacy">Stripe Privacy Policy</a>.
          </li>
          <li>
            <strong>With GitHub, Google or LinkedIn</strong>, only to the extent needed to sign you in, when you choose to use them. When you import your GitHub projects, or
            put a GitHub link in the chat, we ask GitHub for the username or repository in it, and don&apos;t tell it who is asking. If the link is to a repository of someone else&apos;s and you connected your GitHub account, we ask for that account&apos;s commits in it.
          </li>
          <li>
            <strong>With AI apps you connect</strong>, such as Claude or ChatGPT: the data you ask them to read or change through Rayume,
            under those apps&apos; own privacy policies. You can disconnect an app at any time in Settings, Connected apps.
          </li>
          <li>
            <strong>With the calendar app you choose</strong>, such as Google Calendar, only if you turn on your private calendar address and give it to that app:
            each event&apos;s company, role, type, time and place, never your notes. Anyone who has the address can read them. You can replace it or turn it off at any time in Calendar.
          </li>
          <li>
            <strong>Publicly</strong>, in your public profile, which anyone who knows your username can look up, and which shows your
            username, name, profession, summary, picture and links. Your email, phone number, location and resumes are never shown there. Leave those fields
            empty if you don&apos;t want them public.
          </li>
          <li>
            <strong>When the law requires it</strong>, in response to a valid order from a court or authority, or to protect the rights,
            property or safety of our users, the public or us.
          </li>
          <li>
            <strong>If the project changes hands</strong>, for example if it becomes a company, with the new operator, who must keep the
            promises in this policy or ask for your consent to new ones.
          </li>
        </ul>
        <p>Resumes and PDFs you download and send to employers are shared by you, under those employers&apos; own privacy policies.</p>
        <p>
          The browser extension&apos;s use of information follows the{" "}
          <a href="https://developer.chrome.com/docs/webstore/program-policies/limited-use">Chrome Web Store User Data Policy</a>, including
          the Limited Use requirements.
        </p>
      </>
    ),
  },
  {
    id: "transfers",
    title: "Where your data is stored",
    body: (
      <>
        <p>
          Rayume is run from Brazil, and most of your information is stored in the United States. It is sent encrypted, each time you use the part of the Service that
          needs it, and kept for the times in <a href="#retention">How long we keep it</a>.
        </p>
        <Table
          head={["Provider", "What it does with your data", "Where"]}
          rows={[
            ["Supabase", "Stores the database: your account, career content, jobs and resumes", "United States (Oregon)"],
            ["Render", "Runs our API, which every request goes through", "United States (Oregon)"],
            ["Microsoft Azure", "Runs the server that turns your resume into a PDF", "United States (Virginia)"],
            ["Cloudflare", "Stores your PDFs and pictures, and carries our traffic", "United States and its global network"],
            ["Vercel", "Serves the site and counts visits", "United States and its global network"],
            ["OpenRouter, and the model providers it uses", "Process the text of each AI request", "United States and other countries where those providers operate"],
            ["Exa", "Runs the chat's web searches", "United States"],
            ["Resend", "Sends sign-in and reminder emails", "Brazil (São Paulo) and the United States"],
            ["Google", "Holds the inbox that gets what you write to us", "United States and other countries where Google operates"],
            ["Stripe", "Takes the payment, if you buy a plan", "United States and other countries where Stripe operates"],
          ]}
        />
        <p>Each of them must protect your information as this policy describes.</p>
      </>
    ),
  },
  {
    id: "retention",
    title: "How long we keep it",
    body: (
      <>
        <Table
          head={["Data", "How long"]}
          rows={[
            ["Account, profile, career content, resumes, job postings, news about your applications and calendar", `While your account is active. A resume you delete is erased after ${legal.eraseDays} days, except the version you recorded as sent to a job, which is kept with that job until you delete the job. Everything is erased ${legal.eraseDays} days after you delete your account`],
            ["Compiled PDFs and previews", "While the resume version they belong to exists"],
            [
              "Sign-in sessions",
              `Until ${legal.sessionDays} days after the last use, and at most ${legal.sessionMaxDays} days after sign-in; one you sign out of is deleted by that same deadline`,
            ],
            ["Security and usage records", `${legal.logRetentionDays} days, then deleted automatically`],
            ["Feature usage", `${legal.usageRetentionMonths} months, then deleted automatically; turning it off in Settings deletes it right away`],
            ["Payments", `${legal.paymentYears} years, for tax records, even if you delete your account: they are then no longer linked to it. Stripe keeps its own records for as long as the law asks of it`],
            ["Messages you send us", "As long as needed to answer you and keep a record of the request"],
          ]}
        />
        <p>
          <strong>Deleting your account.</strong> When you delete your account in the app, it is closed immediately: you are signed out
          everywhere and nobody can see it, including your public profile. For {legal.eraseDays} days you can change your mind by signing
          in again. After that we erase it from our systems with everything in it, files included, except data we must keep by law, and it
          also leaves our providers&apos; backups as they cycle. Security and usage records stay for the times above, no longer linked to
          you. To have it erased sooner, or if you deleted your account before December 22, 2026, write to {mail}.
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "Security",
    body: (
      <>
        <ul>
          <li>You can sign in with a passkey instead of a password. It works only on rayume.com, so a fake site can&apos;t steal it, and we hold only its public key, so there is no secret of yours for a leak to expose.</li>
          <li>Passwords are hashed with a modern password hashing algorithm; we never store or see them in plain text.</li>
          <li>Session tokens are stored only as hashes, change on every use, and a stolen one that is used again ends the whole session.</li>
          <li>All traffic is encrypted in transit (HTTPS). Your PDFs live in private storage and are served through short-lived links.</li>
          <li>Every request only ever reads the data of the signed-in user, and access to production systems is limited to the team.</li>
        </ul>
        <p>
          No system is perfectly secure. If a security breach affects your personal information, we will notify you and, where required,
          state authorities, within the timeframes the law sets.
        </p>
      </>
    ),
  },
  {
    id: "rights",
    title: "Your rights",
    body: (
      <>
        <p>
          You can ask us to tell you what data we hold about you, give you a copy, correct it, export it, or erase it.
          You can edit or delete most of your data yourself in the app, and download all of it as a JSON file in Settings, Account and data.
          For anything else, write to {mail}. We may ask you to confirm your
          identity, usually by replying from your account&apos;s email address. We won&apos;t charge you or treat you differently for
          exercising your rights.
        </p>
        <h3>State privacy laws</h3>
        <p>
          Depending on your state (including California under the CCPA as amended by the CPRA, and states such as Virginia, Colorado,
          Connecticut, Utah, Texas and Oregon), you may have the right to know what personal information we collect, use and disclose; to
          access and get a portable copy of it; to correct it; to delete it; and to opt out of its sale, sharing for targeted advertising,
          and profiling. We honor these requests for all US users, whether or not a particular law applies to us.
        </p>
        <ul>
          <li>
            <strong>Categories collected in the last 12 months:</strong> identifiers (name, email, username, IP address, account IDs);
            professional or employment-related information (your career content and resumes); internet or other electronic network
            activity (security and usage records, and feature usage); and account login credentials, which are sensitive personal information we use only to
            sign you in.
          </li>
          <li>
            <strong>Sources, purposes and recipients</strong> are described in <a href="#collect">What we collect</a>,{" "}
            <a href="#use">How we use it</a> and <a href="#share">Who we share it with</a>.
          </li>
          <li>
            <strong>Sale and sharing:</strong> we do not sell personal information or share it for cross-context behavioral advertising,
            and we have not done so in the last 12 months. We honor Global Privacy Control signals anyway.
          </li>
          <li>
            <strong>Authorized agents and appeals:</strong> you can use an authorized agent, and if we decline a request you can appeal by
            replying to our answer. We respond within 45 days, as US state laws require.
          </li>
        </ul>
        <p>
          If you&apos;re not satisfied with our answer, you can contact your state attorney general or, in California, the California
          Privacy Protection Agency.
        </p>
      </>
    ),
  },
  {
    id: "children",
    title: "Children and teenagers",
    body: (
      <p>
        Rayume is for people aged {legal.minimumAge} and over, and is not directed to children under 13 (US Children&apos;s Online Privacy
        Protection Act). If you are under 18, you may need a parent or guardian&apos;s permission where you live. If we learn we hold
        information from someone under {legal.minimumAge}, we delete it. Parents or guardians can contact us at {mail}.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <p>
        We will update this policy when the Service or the law changes, and change the date at the top. If a change materially affects how
        we use data we already hold, we will tell you in the app or by email before it takes effect, and ask for your consent where the law
        requires it.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <>
        <p>For any privacy question or request, write to {mail}.</p>
        <p>
          See also our <Link href="/legal/terms">Terms of Service</Link> and <Link href="/legal/cookies">Cookie Policy</Link>.
        </p>
      </>
    ),
  },
];

// people in Brazil get their own document under Brazilian law (./pt-BR.tsx), not a translation of this one
export default async function Privacy() {
  if ((await getLang()) === "pt-BR") return <LegalDoc updated={legal.privacyUpdated} title={pt.title} intro={pt.intro} summary={pt.summary} sections={pt.sections} />;
  return (
    <LegalDoc
      updated={legal.privacyUpdated}
      title="Privacy Policy"
      intro={
        <p>
          Rayume turns your experience into resumes, so it holds some of the most personal information you have: your career. This policy
          explains exactly what we collect, why, and how to control it.
        </p>
      }
      summary={[
        "We collect your account details, the career content you write, the jobs you save and the resumes we make from them.",
        "AI models, reached through OpenRouter, process your text to write and tailor resumes, and are not allowed to train on it.",
        "We don't sell your data, show ads, or use tracking cookies.",
        "Your public profile shows only your name, profession, summary, picture and links, if you fill them in.",
        `We record which features you use, never what you write, for ${legal.usageRetentionMonths} months. One switch in Settings stops it and deletes it.`,
        `Security logs are deleted after ${legal.logRetentionDays} days. Delete your account and everything in it is erased after ${legal.eraseDays} days.`,
        `Write to ${legal.email} to access, correct, export or erase your data.`,
      ]}
      sections={sections}
    />
  );
}
