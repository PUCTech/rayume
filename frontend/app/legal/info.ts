// Facts the legal pages depend on. Change them here, not in the page text.
// Both addresses forward to the team inbox through Cloudflare Email Routing (docs/PROJECT.md, Deployed):
// a new one here needs its own routing rule. Settle anything marked "confirm" before launch.
export const legal = {
  updated: "November 8, 2026",
  // confirm: who is legally responsible (controller under the LGPD). Today it is the project team.
  controller:
    "the Rayume team (Raul Kolaric, Lorenzo Cunha and Thierry Nadjarian), a student project developed at PUCTech, Pontifical Catholic University of São Paulo (PUC-SP), São Paulo, Brazil",
  controllerShort: "the Rayume team",
  email: "privacy@rayume.com",
  // general questions, press and partnerships (the About and Contact pages)
  contact: "hello@rayume.com",
  // confirm: the minimum age. 16 keeps students in, and is above COPPA's 13.
  minimumAge: 16,
  logRetentionDays: 90,
  sessionDays: 30,
};
