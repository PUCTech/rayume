import Link from "next/link";
import { LegalDoc, type Section } from "../doc";
import { plansOnSale } from "@/lib/on-sale";
import { getLang } from "../../server-lang";
import { shareIn } from "../../share";
import * as pt from "./pt-BR";
import { legal } from "../info";

export const generateMetadata = shareIn({
  en: ["Terms of Service · Rayume", "The terms for using Rayume: accounts, your content, AI-written text, templates and liability."],
  "pt-BR": ["Termos de Uso · Rayume", "Os termos para usar o Rayume no Brasil: conta, seu conteúdo, texto escrito por IA, responsabilidade e foro."],
});

const mail = <a href={`mailto:${legal.email}`}>{legal.email}</a>;

const sections = (onSale: boolean): Section[] => [
  {
    id: "agreement",
    title: "Agreement",
    body: (
      <>
        <p>
          These Terms of Service (&ldquo;Terms&rdquo;) are an agreement between you and {legal.controller} (&ldquo;Rayume&rdquo;,
          &ldquo;we&rdquo;, &ldquo;us&rdquo;) about your use of the Rayume website, web app, API and browser extension (the
          &ldquo;Service&rdquo;). By creating an account or using the Service you accept these Terms and our{" "}
          <Link href="/legal/privacy">Privacy Policy</Link>. If you don&apos;t agree, don&apos;t use the Service.
        </p>
        <p>
          <strong>
            Please read <a href="#disputes">Disputes and arbitration</a>: it says most disputes are settled by individual arbitration
            instead of in court or in a class action, and how you can opt out within 30 days.
          </strong>
        </p>
        <p>
          If your account was created before {legal.termsUpdated}, these Terms apply to you from {legal.termsEffective}; until then the
          previous Terms apply.
        </p>
      </>
    ),
  },
  {
    id: "service",
    title: "The Service",
    body: (
      <>
        <p>
          Rayume helps you write your professional experience once, tailor it to job postings with the help of AI, and export it as resumes
          typeset in LaTeX. Rayume is a candidate tool: it is not a job board, a recruiter or an employment agency, and it does not apply to
          jobs for you.
        </p>
        <p>
          The Service is in <strong>beta</strong>{onSale ? ", with a free plan and paid ones" : " and currently free"}. Features may change, be added or be removed, and the Service may be
          unavailable at times. We will tell you in advance before charging for anything you already use.
        </p>
      </>
    ),
  },
  {
    id: "account",
    title: "Your account",
    body: (
      <ul>
        <li>You must be at least {legal.minimumAge} years old, and have a parent or guardian&apos;s permission if the law where you live requires it.</li>
        <li>Give us accurate information and keep your sign-in details secure. You are responsible for what happens in your account.</li>
        <li>Your username must not impersonate someone else or infringe their rights. We may reclaim usernames that do.</li>
        <li>Tell us at {mail} if you think someone else has accessed your account.</li>
      </ul>
    ),
  },
    // paid plans: only once they're on sale, since until then nobody can buy one
    ...(onSale
      ? [
          {
            id: "plans",
            title: "Paid plans",
            body: (
              <>
                <p>
                  The free plan has every feature. A paid plan raises two monthly limits: how many resumes Rayume&apos;s AI writes or tailors for you, and how many messages it answers in the home page&apos;s chat. The{" "}
                  <Link href="/pricing">Pricing page</Link> shows each plan&apos;s limits and its full price, in the currency you pay in, before you pay.
                </p>
                <p>Paid plans are sold by {legal.owner}.</p>
                <ul>
                  <li>
                    <strong>One payment, no renewal.</strong> You pay once for the months you choose. A paid month lasts 31 days. When they end, your account goes back to the
                    free plan with everything in it.
                  </li>
                  <li>
                    <strong>When it starts.</strong> When Stripe, who takes the payment, confirms it. More months of a plan are added after the ones you have, in the currency you paid those in. If you buy Pro
                    during Plus, Pro starts right away. The whole days left of your Plus come off its price, at what you paid for them, and are used up. You always pay at least 1 (R$ 1, €1 or US$1), and
                    Plus worth more than that waits until Pro ends. If that Plus is refunded later, the part of Pro it paid for ends with it.
                  </li>
                  <li>
                    <strong>The limits.</strong> They count by calendar month, Brasília time. A resume counts when the AI finishes it, including when you ask it to write one
                    again. A message counts when the AI answers it, however many searches it takes, including when you ask for another answer. What you don&apos;t use doesn&apos;t carry over.
                  </li>
                  <li>
                    <strong>Changing your mind.</strong> Within 7 days of paying, write to <a href={`mailto:${legal.contact}`}>{legal.contact}</a> and we refund the whole amount, however much you used, to
                    the way you paid. The plan ends with the refund. After that, we refund when the law requires it or when the Service didn&apos;t work as promised.
                  </li>
                  <li>
                    <strong>Refund abuse.</strong> Asking for a refund is your right, and never counts against you by itself. If someone buys and refunds again and again to pay less than the
                    prices shown or to use a paid plan for free, we may stop selling them plans. We tell them why, and the months they paid for and kept go on until they end.
                  </li>
                  <li>
                    <strong>Contested payments.</strong> If you contest a payment with your bank, the months it paid for stop until the bank decides. If the payment stands, they come back, less the days that
                    passed.
                  </li>
                  <li>
                    <strong>Changes.</strong> A change in price or limits never touches months you already paid for. If we stop offering your plan or shut the Service down, we refund the
                    months you have left.
                  </li>
                </ul>
              </>
            ),
          },
        ]
      : []),
  {
    id: "content",
    title: "Your content",
    body: (
      <>
        <p>
          <strong>It stays yours.</strong> Everything you write or upload (your experiences, profile, job postings, pictures) and the
          resumes made from it (&ldquo;Your Content&rdquo;) belongs to you. You can export or delete it at any time.
        </p>
        <p>
          <strong>The license you give us.</strong> You grant us a worldwide, non-exclusive, royalty-free license to host, store, copy,
          process, adapt and display Your Content only as needed to run the Service for you: for example, to send your text to our AI
          provider, compile your PDFs and show your public profile. This license ends when you delete Your Content, except for copies we must
          keep by law or that remain briefly in backups.
        </p>
        <p>
          <strong>Your responsibility.</strong> You confirm that Your Content is truthful, that you have the right to use it, and that it
          doesn&apos;t include other people&apos;s personal data without a lawful reason. Job descriptions you save are for your own use.
        </p>
      </>
    ),
  },
  {
    id: "ai",
    title: "AI-written text",
    body: (
      <>
        <p>
          Rayume uses AI to suggest wording, extract skills and tailor your resume. AI can make mistakes, invent details or overstate what
          you did.
        </p>
        <ul>
          <li>
            <strong>You are responsible for your resume.</strong> Review every line before you use it, and only claim experience, results
            and skills that are true. Misrepresenting yourself to an employer can have serious consequences.
          </li>
          <li>
            To the extent the law allows, you own the text the Service generates for you, and you may use it however you like, including
            commercially. Similar text may be generated for other users.
          </li>
          <li>We don&apos;t use Your Content to train AI models, and our AI provider may not use it for that either.</li>
          <li>
            <strong>No guarantees about outcomes.</strong> We design resumes to be readable by applicant tracking systems, but every
            employer and system is different. We don&apos;t promise interviews, offers or any particular result.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "rules",
    title: "Acceptable use",
    body: (
      <>
        <p>Don&apos;t use the Service to:</p>
        <ul>
          <li>create resumes for other people without their permission, or impersonate anyone;</li>
          <li>upload content that is illegal, infringing, defamatory, or that contains malware;</li>
          <li>break the law, including anti-discrimination, privacy and intellectual property laws;</li>
          <li>access other users&apos; data, probe or break our security, or get around usage limits;</li>
          <li>scrape, overload or reverse engineer the Service, or use it to build a competing product; or</li>
          <li>use the browser extension on pages or in ways that break those websites&apos; terms.</li>
        </ul>
      </>
    ),
  },
  {
    id: "ours",
    title: "Our rights and third-party templates",
    body: (
      <>
        <p>
          The Service, including its software, design, brand and our own templates, belongs to us and our licensors. These Terms give you a
          personal, revocable, non-transferable right to use it for your own job search, and nothing else.
        </p>
        <p>
          <strong>The source code is open.</strong> We also publish Rayume&apos;s code{" "}
          <a href="https://github.com/PUCTech/rayume">on GitHub</a> under the GNU Affero General Public License, version 3. Nothing in these
          Terms limits what that license lets you do with the code. It doesn&apos;t cover the Rayume name and logo, or access to the
          Service we run.
        </p>
        <p>
          Some resume templates are open-source works by third parties (for example Jake&apos;s Resume under the MIT License, and Awesome
          CV, AltaCV and moderncv under the LaTeX Project Public License). They remain subject to their own licenses, and their authors are
          credited in our source code.
        </p>
        <p>
          If you send us feedback or ideas, we may use them without any obligation to you. If you believe content on the Service infringes
          your rights, write to {mail} with the details.
        </p>
      </>
    ),
  },
  {
    id: "ending",
    title: "Ending your account",
    body: (
      <>
        <p>
          You can delete your account at any time in the app. We erase your data {legal.eraseDays} days later, as described in the{" "}
          <Link href="/legal/privacy#retention">Privacy Policy</Link>.
        </p>
        <p>
          We may suspend or close your account if you seriously or repeatedly break these Terms, if the law requires it, or to protect other
          users or the Service. Unless that would be unlawful or create a risk, we will tell you why and give you a chance to export Your
          Content first. If we shut the Service down, we will give you reasonable notice to export it.
        </p>
      </>
    ),
  },
  {
    id: "liability",
    title: "Disclaimers and liability",
    body: (
      <>
        <p>
          We work hard to keep the Service reliable and your data safe. Because it is a {onSale ? "" : "free "}beta, we provide it &ldquo;as is&rdquo; and
          &ldquo;as available&rdquo;, and, to the extent the law allows, we disclaim implied warranties such as merchantability, fitness for
          a particular purpose and non-infringement.
        </p>
        <p>
          To the extent the law allows, we are not liable for indirect or consequential losses, such as lost job opportunities or lost
          profits, and our total liability for any claim related to the Service is limited to the greater of the amount you paid us in the
          12 months before the claim or US$100.
        </p>
        <p>
          <strong>Your statutory rights come first.</strong> Nothing in these Terms limits rights you have as a consumer that cannot be waived
          by contract, including under the consumer protection laws of your state, or our liability for fraud, gross negligence or wilful
          misconduct.
        </p>
      </>
    ),
  },
  {
    id: "disputes",
    title: "Disputes and arbitration",
    body: (
      <>
        <p>
          <strong>Talk to us first.</strong> Before starting any claim, write to {mail} with your name, username, what happened and what
          you want. We&apos;ll do the same with you. Both sides agree to try in good faith to resolve it for 60 days before going further.
        </p>
        <p>
          <strong>Arbitration.</strong> If it isn&apos;t resolved, you and Rayume agree that any dispute about the Service or these Terms
          will be decided by binding individual arbitration, not in court, except as listed below. The Federal Arbitration Act governs this
          section. The American Arbitration Association (AAA) runs it under its Consumer Arbitration Rules, including its rules for
          multiple or mass filings when they apply. You pay no more than the filing fee the AAA&apos;s consumer rules allow; we pay the
          rest of the AAA&apos;s and the arbitrator&apos;s fees. The hearing happens by video or phone, or in the county where you live,
          and an arbitrator can award you the same individual relief a court could.
        </p>
        <p>
          <strong>No class actions.</strong> You and Rayume may each bring claims only on an individual basis, not as a plaintiff or class
          member in any class, collective or representative proceeding, and both sides waive a jury trial. If this waiver is found
          unenforceable for a claim, that claim goes to court instead, and is never arbitrated as a class.
        </p>
        <p>
          <strong>What stays in court.</strong> Either side may bring an individual claim in small claims court, or ask a court to stop
          misuse of the Service or of intellectual property. Claims for public injunctive relief, where the law doesn&apos;t allow them to
          be arbitrated, go to court after the individual claims are arbitrated.
        </p>
        <p id="opt-out" className="scroll-mt-28">
          <strong>Opting out.</strong> You can reject this arbitration agreement by emailing {mail} within 30 days of accepting these Terms
          (for existing accounts, within 30 days of {legal.termsEffective}), with your name, username and a clear statement that you opt out
          of arbitration. Opting out changes nothing else in these Terms. If we later change this section, the change won&apos;t apply to a
          dispute you have already told us about, and you can reject it within 30 days.
        </p>
        <p>
          <strong>Governing law.</strong> Apart from the Federal Arbitration Act, these Terms are governed by the laws of the State of{" "}
          {legal.governingState}, without regard to its conflict-of-law rules, and you keep the protection of the consumer laws of the state
          where you live. Anything that goes to court is heard in the state or federal courts for the county where you live.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes to these Terms",
    body: (
      <p>
        We may update these Terms as the Service evolves. We will change the date at the top and, for material changes, tell you in the app
        or by email at least 30 days before they take effect. If you keep using the Service after that, the new Terms apply; if you
        don&apos;t agree, you can delete your account.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <p>
        Questions about these Terms? Write to {mail}. If any part of these Terms is found unenforceable, the rest stays in effect. These Terms
        and our policies are the whole agreement between you and us about the Service.
      </p>
    ),
  },
];

// people in Brazil get their own document under Brazilian law (./pt-BR.tsx), not a translation of this one
export default async function Terms() {
  const onSale = await plansOnSale();
  if ((await getLang()) === "pt-BR") return <LegalDoc updated={legal.termsUpdated} title={pt.title} intro={pt.intro} summary={pt.summary(onSale)} sections={pt.sections(onSale)} />;
  return (
    <LegalDoc
      updated={legal.termsUpdated}
      title="Terms of Service"
      intro={
        <p>
          The rules for using Rayume, written to be read. They never take away the consumer rights the law where you live gives you.
        </p>
      }
      summary={[
        `You need to be ${legal.minimumAge} or older, and you're responsible for your account.`,
        "Your content and the resumes made from it are yours. We use them only to run the Service for you.",
        "AI drafts text; you check it. Only claim what's true, and we can't promise interviews or offers.",
        ...(onSale ? ["A paid plan is one payment that never renews, and you can cancel it within 7 days for all of it back."] : []),
        `Rayume is a ${onSale ? "" : "free "}beta, provided as is, and your consumer rights always come first.`,
        "Disputes go to individual arbitration, not class actions, unless you opt out within 30 days. Small claims court stays open.",
      ]}
      sections={sections(onSale)}
    />
  );
}
