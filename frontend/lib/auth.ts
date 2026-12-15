// The browser's side of docs/backend/endpoints/auth.md. The access token lives in this module only (never
// in storage); the refresh token is an HttpOnly cookie on /auth that the browser sends by itself.
import { LOCALE_COOKIE, isLang, isPublic, localize, readCookie, setLocaleCookie, unprefix, type Lang } from "./i18n";

const api = process.env.NEXT_PUBLIC_API_URL;

export type Provider = "github" | "google" | "linkedin";
export type Link = { label: string; url: string };
export type User = {
  public_id: string;
  name: string;
  username: string;
  email: string;
  language: "en" | "pt-BR";
  profession: string | null;
  summary: string | null;
  phone: string | null;
  address: string | null;
  links: Link[];
  picture_url: string | null;
  // finished onboarding (PATCH /me {onboarded: true}); never set back
  onboarded: boolean;
  // confirmed through the link POST /auth/register emails (or a provider, or a reset link)
  email_verified: boolean;
  // how the account signs in
  has_password: boolean;
  github_connected: boolean;
  google_connected: boolean;
  linkedin_connected: boolean;
};
type Session = { access_token: string; expires_in: number; user: User };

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

// a minute early, so a token never expires between the check and the request
function keep(s: Session) {
  token = { value: s.access_token, until: Date.now() + (s.expires_in - 60) * 1000, user: s.user };
  return s.user;
}

// The language of the page someone signs up or signs in on, kept for this tab until the session it starts is settled
// (sessionStorage: it survives a provider's sign-in, which leaves the site and comes back in the same tab)
const ASKED = "rayume:auth-lang";
export function rememberAuthLanguage() {
  try {
    sessionStorage.setItem(ASKED, document.documentElement.lang);
  } catch {}
}
function takeAuthLanguage() {
  try {
    const lang = sessionStorage.getItem(ASKED);
    sessionStorage.removeItem(ASKED);
    return lang;
  } catch {
    return null;
  }
}

// Signed in, the account's language wins (docs/PROJECT.md, Languages): the locale cookie follows it, and a page in
// the other language moves to the account's. The exception is a new account (not onboarded) made from a page in
// some language: it takes that one, so nobody has to look for the setting. Only then, so a stale cookie or a
// browser in another language never changes an account.
// Waited on before any other request, so what /me answers already has it.
async function settle(user: User) {
  if (typeof document === "undefined") return user;
  const page = document.documentElement.lang;
  if (!isLang(page)) return user;
  const asked = takeAuthLanguage();
  if (isLang(asked) && !user.onboarded && user.language !== asked) {
    await send("PATCH", "/me", { language: asked }, { Authorization: `Bearer ${token?.value}` }).then(
      () => (user.language = asked),
      () => {},
    );
  }
  if (readCookie(LOCALE_COOKIE) !== user.language) setLocaleCookie(user.language);
  // only once the cookie took (a browser that refuses it would reload forever), and not on the sign-in pages,
  // which go on to the app by themselves, and the app reads the cookie
  const auth = /^\/(?:login|signup|forgot-password|reset-password|verify-email)\b/.test(unprefix(window.location.pathname));
  if (user.language !== page && !auth && readCookie(LOCALE_COOKIE) === user.language) showIn(user.language);
  return user;
}

// the page the browser is on, in a language: a public page has its own address, the app reads the cookie
export function showIn(lang: Lang) {
  const { pathname, search, hash } = window.location;
  const en = unprefix(pathname);
  if (isPublic(en)) window.location.assign(localize(lang, en) + search + hash);
  else window.location.reload();
}

export const login = (email: string, password: string) => post<Session>("/auth/login", { email, password }).then(keep).then(settle);

export const register = (body: { email: string; password: string; username: string; name: string }) => post<Session>("/auth/register", body).then(keep).then(settle);

// 202 whether or not the email has an account; the link lands on /reset-password#token=...
export const forgotPassword = (email: string) => post<void>("/auth/password/forgot", { email });

// the link from the sign-up email lands on /verify-email#token=...; no bearer, it may open in another browser
export const verifyEmail = (token: string) => post<void>("/auth/email/verify", { token });
export const resendVerification = () => authed<void>("POST", "/auth/email/resend");

// signs every other session out and this one in
export const resetPassword = (token: string, password: string) => post<Session>("/auth/password/reset", { token, password }).then(keep).then(settle);

// One refresh at a time. A second refresh sent with the same cookie looks like a stolen token and signs the
// user out on every device, so tabs share one promise and the Web Lock queues other tabs behind it; the
// queued tab then sends the cookie the first one rotated to. null: signed out (401).
export function refresh(): Promise<User | null> {
  const once = () =>
    post<Session>("/auth/refresh").then((s) => settle(keep(s)), (e) => {
      if (!(e instanceof ApiError && e.status === 401)) throw e;
      token = null;
      return null;
    });
  // request() resolves to what the callback's promise resolves to; its types nest the promise instead
  return (refreshing ??= (navigator.locks.request("rayume:refresh", once) as unknown as Promise<User | null>).finally(() => (refreshing = null)));
}

const fresh = () => token && Date.now() < token.until;
// signed in, as far as this tab already knows (no request)
export const hasSession = () => !!fresh();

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

// Change (or, on a provider-only account, set) the password while signed in. The API signs out every other session
// and starts a new one here: a new refresh cookie, and the access token kept below.
export async function changePassword(current: string | null, next: string) {
  const s = await authed<Session>("POST", "/auth/password/change", { ...(current ? { current_password: current } : {}), new_password: next });
  return keep(s);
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
  await post("/auth/logout").catch(() => {});
}

// redirect_to comes back from the URL, so only a path on this site, never //host or /\host
export const safePath = (p: string | string[] | undefined) => (typeof p === "string" && /^\/(?![/\\])/.test(p) ? p : "/resumes");

// a plain link: the API redirects to the provider and back, then sets the refresh cookie
export const signInUrl = (provider: Provider, redirectTo: string) => `${api}/auth/${provider}?redirect_to=${encodeURIComponent(redirectTo)}`;

// Connects a provider to the signed-in account. The API answers with the provider's URL instead of a
// redirect, so the bearer token can go with the request; the browser then goes there.
export async function link(provider: Provider, redirectTo: string) {
  if (!fresh()) await refresh();
  if (!token) throw new ApiError(401);
  const { url } = await post<{ url: string }>(`/auth/${provider}/link?redirect_to=${encodeURIComponent(redirectTo)}`, undefined, { Authorization: `Bearer ${token.value}` });
  window.location.assign(url);
}
