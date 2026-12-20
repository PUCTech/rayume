// Facts the legal pages depend on. Change them here, not in the page text.
// Both addresses forward to the team inbox through Cloudflare Email Routing (docs/PROJECT.md, Deployed):
// a new one here needs its own routing rule. Settle anything marked "confirm" before launch.
export const legal = {
  updated: "December 20, 2026",
  // the Terms changed on their own (arbitration added); accounts made before termsUpdated move over on termsEffective,
  // 30 days later, as the Terms' own Changes section promises
  termsUpdated: "December 14, 2026",
  termsEffective: "January 13, 2027",
  // the Cookie Policy added what the site and the extension keep in browser storage
  cookiesUpdated: "December 20, 2026",
  // the Privacy Policy: OpenRouter instead of Gemini, providers named, connected AI apps, the FAQ box, LinkedIn sign-in
  privacyUpdated: "December 20, 2026",
  // confirm: the governing law. No US entity yet, so a neutral state; the consumer's own state laws still apply.
  governingState: "Delaware",
  // confirm: who is legally responsible for the Service. Today it is the project team.
  controller:
    "the Rayume team (Raul Kolaric, Lorenzo Cunha and Thierry Nadjarian), a student project developed at PUCTech",
  controllerShort: "the Rayume team",
  // the same two, for the Brazilian documents (each file's pt-BR.tsx)
  controllerPt: "o time do Rayume (Raul Kolaric, Lorenzo Cunha e Thierry Nadjarian), um projeto estudantil desenvolvido na PUCTech",
  controllerShortPt: "o time do Rayume",
  email: "privacy@rayume.com",
  // general questions, press and partnerships (the About and Contact pages)
  contact: "hello@rayume.com",
  // confirm: the minimum age. 16 keeps students in, and is above COPPA's 13.
  minimumAge: 16,
  logRetentionDays: 90,
  sessionDays: 30,
};
