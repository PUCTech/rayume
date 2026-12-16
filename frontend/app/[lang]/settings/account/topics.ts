// The account's topics, each a page under /settings/account (settings/account/[topic]). Plain data, so the server page can list them.
export const topics = ["password", "sign-in", "devices", "appearance", "data", "delete"] as const;
export type Topic = (typeof topics)[number];
export const isTopic = (s: string): s is Topic => (topics as readonly string[]).includes(s);
