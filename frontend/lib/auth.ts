// The browser's side of docs/backend/api.md. The access token lives in this module only (never
// in storage); the refresh token is an HttpOnly cookie on /auth that the browser sends by itself.
import { LOCALE_COOKIE, isLang, readCookie, setLocaleCookie, type Lang } from "./i18n";
import { eraseKept, keptFor } from "./kept";

const api = process.env.NEXT_PUBLIC_API_URL;

export type Provider = "github" | "google" | "linkedin";
export type Link = { label: string; url: string };
export type User = {
  public_id: string;
  name: string;
  username: string;
  email: string;
  language: "en" | "pt-BR";
  // the Master Resume's language (BCP 47) as an import or the user said; null: neither has. To know it, read written_in
  resume_language: string | null;
  written_in: string;
  profession: string | null;
  summary: string | null;
  phone: string | null;
  address: string | null;
  links: Link[];
  // what they know that no experience names, spoken languages included ("English (Fluent)")
  skills: string[];
  career_stage: CareerStage | null;
  target_role: string | null;
  picture_url: string | null;
  // what the account picked in Settings; always complete (defaults filled in by the API)
  preferences: Preferences;
  // finished onboarding (PATCH /me {onboarded: true}); never set back
  onboarded: boolean;
  // confirmed through the link POST /auth/register emails (or a provider, or a reset link)
  email_verified: boolean;
  // how the account signs in
  has_password: boolean;
  // a password sign-in also asks for a code emailed to them
  two_step: boolean;
  github_connected: boolean;
  google_connected: boolean;
  linkedin_connected: boolean;
};
// master_setup: the Master Resume's font, size and margins (null: the template's own); skill_groups: its Technical Skills lines
export type Preferences = { template: string; master_setup: { font: string | null; size: string | null; margin: string | null } | null; skill_groups: { label: string; items: string[] }[]; tailor_action: "ask" | "tailor" | "save"; page_button: boolean; side_panel: boolean; summary: boolean; past_jobs_until: string | null; usage_events: boolean | null; reminder_emails: boolean; bell_seen_at: string | null };
export type CareerStage = "student" | "graduating" | "junior" | "experienced";
type Session = { access_token: string; expires_in: number; user: User; restored?: boolean };
export const restoredKey = "rayume:restored";
export const signedInKey = "rayume:signed-in";

// detail is the API's code ("invalid_credentials", "email_taken", ...); status 0 means the API wasn't reached;
// body is the whole error body, for the routes that say more than a code (POST /renders/live's lines)
export class ApiError extends Error {
  // retryAfter: seconds, from a 429's Retry-After header
  constructor(readonly status: number, readonly detail?: unknown, readonly body?: Record<string, unknown>, readonly retryAfter?: number) {
    super(typeof detail === "string" ? detail : `HTTP ${status}`);
  }
}

let token: { value: string; until: number; user: User } | null = null;
let refreshing: Promise<User | null> | null = null;

// what a tab holds of an account in memory is dropped when another signs in to it without a reload
let account: string | undefined;
const switched = new Set<() => void>();
export const onSwitch = (drop: () => void) => void switched.add(drop);

const post = <T,>(path: string, body?: object, headers?: Record<string, string>) => send<T>("POST", path, body, headers);

// read: how a successful response is read, JSON unless a route answers a file
async function send<T>(method: string, path: string, body?: object, headers?: Record<string, string>, read: (res: Response) => Promise<T> = (res) => res.json()): Promise<T> {
  let res: Response;
  try {
    res = await fetch(api + path, {
      method,
      credentials: "include",
      headers: body ? { "Content-Type": "application/json", ...headers } : headers,
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0);
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new ApiError(res.status, data.detail, data, Number(res.headers.get("Retry-After")) || undefined);
  }
  if (res.status === 204) return undefined as T;
  // 202 has a body on a queued render (renders.md) and none on forgot-password
  if (res.status === 202) return res.text().then((t) => (t ? JSON.parse(t) : undefined));
  return read(res);
}

function remember(on: boolean) {
  document.documentElement.toggleAttribute("data-signed-in", on);
  try {
    if (on) localStorage.setItem(signedInKey, "1");
    else localStorage.removeItem(signedInKey);
  } catch {}
}

// How this browser last signed in, tagged on the login page; it outlives signing out. A provider's is only a mark in the
// tab when they leave for it (leftFor), kept once they're back and signed in
export type Way = Provider | "password" | "passkey";
const lastWayKey = "rayume:last-way";
const leftForKey = "rayume:left-for";
export const leftFor = (p: Provider) => {
  try {
    sessionStorage.setItem(leftForKey, p);
  } catch {}
};
export const lastWay = () => {
  try {
    return localStorage.getItem(lastWayKey);
  } catch {
    return null;
  }
};

// a minute early, so a token never expires between the check and the request
function keep(s: Session, way?: Way) {
  try {
    const used = way ?? sessionStorage.getItem(leftForKey);
    if (used) localStorage.setItem(lastWayKey, used);
    sessionStorage.removeItem(leftForKey);
  } catch {}
  token = { value: s.access_token, until: Date.now() + (s.expires_in - 60) * 1000, user: s.user };
  if (s.restored) sessionStorage.setItem(restoredKey, "1");
  remember(true);
  if (account && account !== s.user.public_id) switched.forEach((drop) => drop());
  account = s.user.public_id;
  if (keptFor() && keptFor() !== account) void eraseKept();
  return s.user;
}

// Signed in, the account's language wins (docs/PROJECT.md, Languages): the locale cookie follows it, and a page in
// the other language moves to the account's. A new account already has the language of the page it was made on:
// sign-up and the providers' sign-in send it (register's `language`, signInUrl's), so a stale cookie or a browser in
// another language never changes an account.
async function settle(user: User) {
  if (typeof document === "undefined") return user;
  const page = document.documentElement.lang;
  if (!isLang(page)) return user;
  if (readCookie(LOCALE_COOKIE) !== user.language) setLocaleCookie(user.language);
  // only once the cookie took (a browser that refuses it would reload forever), and not on the sign-in pages,
  // which go on to the app by themselves, and the app reads the cookie
  const auth = /^\/(?:login|signup|forgot-password|reset-password|verify-email|unsubscribe|passkey)\b/.test(window.location.pathname);
  if (user.language !== page && !auth && readCookie(LOCALE_COOKIE) === user.language) showIn(user.language);
  return user;
}

// the page the browser is on, in a language (the cookie says which): reloaded without a ?lang= that would ask for another
export function showIn(lang: Lang) {
  setLocaleCookie(lang);
  const url = new URL(window.location.href);
  url.searchParams.delete("lang");
  window.location.assign(url);
}

// two-step sign-in answers a right password with 403 code_needed and an email; the same call with its code signs in
export const login = (email: string, password: string, code?: string) => post<Session>("/auth/login", { email, password, code }).then((s) => keep(s, "password")).then(settle);
export const needsCode = (e: unknown) => e instanceof ApiError && e.detail === "code_needed";

// A passkey instead: the browser shows the ones it has for Rayume, checks the person and signs our challenge
export async function signInWithPasskey() {
  const options = await post<PublicKeyCredentialRequestOptionsJSON>("/auth/passkeys/login/options");
  const credential = await navigator.credentials.get({ publicKey: PublicKeyCredential.parseRequestOptionsFromJSON(options) });
  return post<Session>("/auth/passkeys/login", { credential: JSON.stringify(credential) }).then((s) => keep(s, "passkey")).then(settle);
}

// the /connect request an AI app sent this visitor with, when signing in is a step of it
export function connecting() {
  const to = safePath(new URLSearchParams(window.location.search).get("redirect_to") ?? undefined);
  return to.startsWith("/connect?") ? to : undefined;
}

// the site this visit came from, by its host alone: the AI app's, for someone connecting one, since it sends no referrer.
// undefined for our own pages, a typed address or a site that hides it
export function cameFrom() {
  try {
    const app = new URLSearchParams(connecting()?.split("?")[1]).get("redirect_uri");
    const host = new URL(app ?? document.referrer).hostname;
    return host === window.location.hostname || !/^[a-z0-9.-]{1,100}$/.test(host) ? undefined : host;
  } catch {}
}

export const register = (body: { email: string; password: string; username: string; name: string; language: Lang }) =>
  post<Session>("/auth/register", { ...body, came_from: cameFrom() }).then((s) => keep(s, "password")).then(settle);

// 202 whether or not the email has an account; the link lands on /reset-password#token=...
export const forgotPassword = (email: string) => post<void>("/auth/password/forgot", { email });
// the 6-digit code from that email, traded for the one-time token resetPassword takes
export const verifyResetCode = (email: string, code: string) => post<{ token: string }>("/auth/password/verify", { email, code }).then((r) => r.token);

// the link from the sign-up email lands on /verify-email#token=...; no bearer, it may open in another browser
export const verifyEmail = (token: string) => post<void>("/auth/email/verify", { token });
// the link in a reminder email lands on /unsubscribe#token=...; no bearer, whoever holds the email can stop them
export const unsubscribe = (token: string) => post<void>(`/reminders/unsubscribe/${encodeURIComponent(token)}`);
export const resendVerification = () => authed<void>("POST", "/auth/email/resend");

// signs every other session out and this one in
export const resetPassword = (token: string, password: string) => post<Session>("/auth/password/reset", { token, password }).then((s) => keep(s, "password")).then(settle);

// One refresh at a time. Every refresh changes the cookie, and one that is two changes old looks stolen and ends the
// session, so tabs share one promise and the Web Lock queues other tabs behind it; the
// queued tab then sends the cookie the first one rotated to. null: signed out (401).
export function refresh(): Promise<User | null> {
  const once = () =>
    post<Session>("/auth/refresh").then((s) => settle(keep(s)), (e) => {
      if (!(e instanceof ApiError && e.status === 401)) throw e;
      token = null;
      remember(false);
      if (keptFor()) void eraseKept();
      return null;
    });
  // request() resolves to what the callback's promise resolves to; its types nest the promise instead
  return (refreshing ??= (navigator.locks.request("rayume:refresh", once) as unknown as Promise<User | null>).finally(() => (refreshing = null)));
}

const fresh = () => token && Date.now() < token.until;
// signed in, as far as this tab already knows (no request)
export const hasSession = () => !!fresh();
export const knownUser = () => (fresh() ? token!.user : null);

// who's signed in, refreshing first when the access token is missing or about to expire
export async function currentUser() {
  if (!fresh()) await refresh();
  return token?.user ?? null;
}

// A request as the signed-in user, with the bearer token. Refreshes first when the token is missing or about to
// expire, and once more on a 401 (revoked, or a clock that's off); a second 401 means signed out.
// read is as send's: a route that answers a file passes (res) => res.blob().
export async function authed<T>(method: string, path: string, body?: object, read?: (res: Response) => Promise<T>): Promise<T> {
  for (const retry of [false, true]) {
    if (retry || !fresh()) await refresh();
    if (!token) break;
    try {
      return await send<T>(method, path, body, { Authorization: `Bearer ${token.value}` }, read);
    } catch (e) {
      if (retry || !(e instanceof ApiError && e.status === 401)) throw e;
    }
  }
  throw new ApiError(401);
}

// A new profile picture (PUT /me/picture, multipart): the API re-encodes it and answers the updated user
export async function uploadPicture(file: File): Promise<User> {
  if (!fresh()) await refresh();
  if (!token) throw new ApiError(401);
  const form = new FormData();
  form.append("file", file);
  let res: Response;
  try {
    res = await fetch(api + "/me/picture", { method: "PUT", credentials: "include", headers: { Authorization: `Bearer ${token.value}` }, body: form });
  } catch {
    throw new ApiError(0);
  }
  if (!res.ok) throw new ApiError(res.status, (await res.json().catch(() => ({}))).detail);
  return res.json();
}

// Always clears the session here, even if the API can't be reached: the cookie then expires on its own.
export async function logout() {
  token = null;
  remember(false);
  await Promise.all([post("/auth/logout").catch(() => {}), eraseKept()]);
}

// redirect_to comes back from the URL, so only a path on this site, never //host or /\host
export const safePath = (p: string | string[] | undefined) => (typeof p === "string" && /^\/(?![/\\])/.test(p) ? p : "/home");

// a plain link: the API redirects to the provider and back, then sets the refresh cookie. language is the page's,
// which an account this sign-in creates takes
export const signInUrl = (provider: Provider, redirectTo: string, language: Lang = "en", from?: string) =>
  `${api}/auth/${provider}?${new URLSearchParams({ redirect_to: redirectTo, language, ...(from && { came_from: from }) })}`;

// Settings → Change password, with the current one: a new session here, every other device signed out
export async function changePassword(current_password: string, new_password: string) {
  if (!fresh()) await refresh();
  if (!token) throw new ApiError(401);
  return post<Session>("/auth/password/change", { current_password, new_password }, { Authorization: `Bearer ${token.value}` }).then(keep);
}

// Settings → Two-step sign-in, on or off with the current password
export async function setTwoStep(on: boolean, current_password: string) {
  if (!fresh()) await refresh();
  if (!token) throw new ApiError(401);
  return send<User>("PUT", "/auth/two-step", { on, current_password }, { Authorization: `Bearer ${token.value}` });
}

// Connects a provider to the signed-in account. The API answers with the provider's URL instead of a
// redirect, so the bearer token can go with the request; the browser then goes there.
export async function link(provider: Provider, redirectTo: string) {
  if (!fresh()) await refresh();
  if (!token) throw new ApiError(401);
  const { url } = await post<{ url: string }>(`/auth/${provider}/link?redirect_to=${encodeURIComponent(redirectTo)}`, undefined, { Authorization: `Bearer ${token.value}` });
  window.location.assign(url);
}
