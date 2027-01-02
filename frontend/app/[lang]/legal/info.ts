// Facts the legal pages depend on. Change them here, not in the page text.
// Both addresses forward to the team inbox through Cloudflare Email Routing (docs/PROJECT.md, Deployed):
// a new one here needs its own routing rule. Settle anything marked "confirm" before launch.
export const legal = {
  // termsUpdated and privacyUpdated: LEGAL_VERSION in the backend's auth.py is the later of the two, saved with each new account.
  // the Terms: what's left of Plus comes off a Pro; no more sales to who abuses refunds; the code's license (not material, so no new notice). Accounts made before termsUpdated move over on termsEffective, 30 days later, as the
  // Terms' own Changes section promises
  termsUpdated: "January 2, 2027",
  termsEffective: "January 25, 2027",
  // the Cookie Policy: the signed-in note in local storage, the gallery's pages of your resume, when we offered a passkey, and how you last signed in
  cookiesUpdated: "December 25, 2026",
  accessibilityUpdated: "December 25, 2026",
  // the Privacy Policy: the home page's chats, kept until deleted, and what they send the AI; how long sessions last; feature usage; payments; dictation;
  // links and files sent in the chat; its web searches; where each provider keeps data; passkeys; reminder emails; the country, for the currency
  privacyUpdated: "January 2, 2027",
  // confirm: the governing law. No US entity yet, so a neutral state; the consumer's own state laws still apply.
  governingState: "Delaware",
  // who is legally responsible for the Service, and who sells its plans: Raul, by name only (Raul, 2026-12-24)
  controller: "Raul Kolaric, an individual in Brazil",
  // the same, for the Brazilian documents (each file's pt-BR.tsx)
  controllerPt: "Raul Kolaric, pessoa física, no Brasil",
  owner: "Raul Kolaric",
  email: "privacy@rayume.com",
  // general questions, press and partnerships (the About and Contact pages)
  contact: "hello@rayume.com",
  // confirm: the minimum age. 16 keeps students in, and is above COPPA's 13.
  minimumAge: 16,
  logRetentionDays: 90,
  // feature usage (EVENTS in the backend's cleanup.py)
  usageRetentionMonths: 25,
  // a payment, kept for tax records even after the account is erased (BOOKS in cleanup.py)
  paymentYears: 5,
  // a deleted resume or account can come back for this long, then it is erased (ERASE_AFTER in routers/users.py, DELETED in cleanup.py)
  eraseDays: 30,
  // since the last use, and since sign-in at most (REFRESH_TOKEN_TTL_DAYS and SESSION_MAX_DAYS in the backend)
  sessionDays: 30,
  sessionMaxDays: 180,
};
