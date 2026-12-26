import Link from "next/link";
import { LegalDoc, Table, type Section } from "../doc";
import { getLang } from "../../server-lang";
import { shareIn } from "../../share";
import * as pt from "./pt-BR";
import { legal } from "../info";

export const generateMetadata = shareIn({
  en: ["Cookie Policy · Rayume", "The cookies Rayume uses to sign you in and remember your language, and why there is no cookie banner."],
  "pt-BR": ["Política de Cookies · Rayume", "Os cookies que o Rayume usa para te conectar e lembrar seu idioma, e por que não tem banner de cookies."],
});

const sections: Section[] = [
  {
    id: "what",
    title: "What cookies are",
    body: (
      <p>
        Cookies are small text files a website stores in your browser so it can remember something between pages or visits, such as the fact
        that you are signed in. Similar technologies include local storage. This policy covers all of them.
      </p>
    ),
  },
  {
    id: "ours",
    title: "The cookies we use",
    body: (
      <>
        <p>Rayume uses four cookies: two to sign you in and two to show the site in your language. That is the complete list.</p>
        <Table
          head={["Cookie", "Purpose", "Duration", "Type"]}
          rows={[
            [
              <code key="r">refresh_token</code>,
              "Keeps you signed in. It holds a random session token, is unreadable by scripts (HttpOnly), is sent only over HTTPS and only to our sign-in endpoints, and changes every time it is used.",
              `Until you sign out, or ${legal.sessionDays} days after you last used Rayume, and at most ${legal.sessionMaxDays} days after you signed in`,
              "First-party, strictly necessary",
            ],
            [
              <code key="o">oauth_state</code>,
              "Protects sign-in with GitHub, Google or LinkedIn from forged requests by checking that the response belongs to the sign-in you started.",
              "10 minutes, or until sign-in finishes",
              "First-party, strictly necessary",
            ],
            [
              <code key="l">locale</code>,
              "Remembers the language you chose (English or Portuguese), in the footer, in the language suggestion or in your account, so every page opens in it. It holds only that choice.",
              "1 year, or until you choose again",
              "First-party, functional",
            ],
            [
              <code key="h">locale_hint</code>,
              "Set when your browser asks for Portuguese or your connection comes from Brazil, so the site can offer the Portuguese version once. We read the country from your IP address, as our host reports it, only to decide this; we don't store it. The cookie holds only the language offered.",
              "Until you close your browser",
              "First-party, functional",
            ],
          ]}
        />
        <p>
          We don&apos;t use analytics, advertising, social media or tracking cookies, and no third party sets cookies through Rayume. GitHub,
          Google and LinkedIn set their own cookies on their own sites when you sign in with them, under their policies.
        </p>
        <h3>Browser storage</h3>
        <ul>
          <li>Display choices (list or board view, theme) and the boxes you tick in our guides stay in your browser&apos;s local storage.</li>
          <li>While you&apos;re signed in, local storage also holds a note that says only that, so our pages don&apos;t show you the sign-in links while they load. Signing out removes it.</li>
          <li>When you add a passkey or answer our offer of one, local storage keeps the date, so we don&apos;t ask again for 90 days. Removing a passkey in Settings erases it.</li>
          <li>Local storage also keeps how you last signed in on this browser (a passkey, your password, GitHub, Google or LinkedIn), to mark it on the login page. It doesn&apos;t say which account, it isn&apos;t sent to us, and it stays after you sign out.</li>
          <li>
            The template gallery keeps your own resume in each template you&apos;ve seen (its PDF and a picture of its first page) in your
            browser&apos;s database (IndexedDB), and which account they belong to in local storage, so they show at once next time. A page is replaced
            when your resume or the template changes, and after 30 days. All of them are erased when you sign out or delete your account, when
            someone else signs in, and, if your session has ended, the next time you open Rayume.
          </li>
          <li>While you sign up, the CV text you paste or import stays in that tab&apos;s session storage until you finish, so a reload loses nothing.</li>
          <li>
            The browser extension keeps the jobs you open with it (the job, its fit score and the resume made for it) in the extension&apos;s own
            storage, and its short-lived sign-in token in memory until you close the browser.
          </li>
        </ul>
        <p>None of it is sent anywhere except to Rayume, to do what you asked. Clearing your browser&apos;s site data removes it.</p>
      </>
    ),
  },
  {
    id: "consent",
    title: "Why there’s no cookie banner",
    body: (
      <>
        <p>
          Strictly necessary cookies don&apos;t require consent: they only keep you signed in and your account secure. The two language
          cookies only remember a language, which you can change at any time. US state privacy laws don&apos;t require consent for any of
          them, and because we don&apos;t sell or share data for advertising, there is nothing to opt out of.
        </p>
        <p>
          If we ever add cookies that aren&apos;t strictly necessary, such as analytics, we will update this policy first and ask for your
          consent before setting them.
        </p>
      </>
    ),
  },
  {
    id: "control",
    title: "Controlling cookies",
    body: (
      <p>
        You can block or delete cookies in your browser settings. If you block the two sign-in cookies above, you won&apos;t be able to stay
        signed in, but the public pages of the site still work; without the language cookies, pages open in English unless their address
        says otherwise. Signing out deletes the <code>refresh_token</code> cookie and ends that session.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <p>
        Questions? Write to <a href={`mailto:${legal.email}`}>{legal.email}</a>. For how we handle personal data in general, see the{" "}
        <Link href="/legal/privacy">Privacy Policy</Link>.
      </p>
    ),
  },
];

// people in Brazil get their own document under Brazilian law (./pt-BR.tsx), not a translation of this one
export default async function Cookies() {
  if ((await getLang()) === "pt-BR") return <LegalDoc updated={legal.cookiesUpdated} title={pt.title} intro={pt.intro} summary={pt.summary} sections={pt.sections} />;
  return (
    <LegalDoc
      title="Cookie Policy"
      updated={legal.cookiesUpdated}
      intro={<p>Rayume keeps cookies to the minimum it needs to sign you in and show the site in your language, and nothing more.</p>}
      summary={[
        "We use four cookies: two keep you signed in securely, two remember your language.",
        "No analytics, advertising or tracking cookies, and no third-party cookies.",
        "Strictly necessary cookies don't need consent, so there's no banner.",
        "If that ever changes, we'll ask first.",
      ]}
      sections={sections}
    />
  );
}
