// Passkeys (docs/security/README.md, Passkeys). Signing in with one is lib/auth.ts's signInWithPasskey.
import { ApiError, authed } from "./auth";

export type Passkey = { id: string; os: string | null; browser: string | null; mobile: boolean; created_at: string; last_used_at: string | null };

// the browser can make and use them (every current one)
export const passkeysWork = () => typeof PublicKeyCredential !== "undefined" && "parseCreationOptionsFromJSON" in PublicKeyCredential;

export const listPasskeys = () => authed<Passkey[]>("GET", "/auth/passkeys");
export const removePasskey = (id: string) =>
  authed<void>("DELETE", `/auth/passkeys/${id}`).then(() => {
    try {
      localStorage.removeItem(askedKey); // the 90 days counted from having one
    } catch {}
  });

// 403 password_needed once the sign-in is over 15 minutes old: call again with the password
export async function addPasskey(current_password?: string) {
  const options = await authed<PublicKeyCredentialCreationOptionsJSON>("POST", "/auth/passkeys/options", { current_password });
  const credential = await navigator.credentials.create({ publicKey: PublicKeyCredential.parseCreationOptionsFromJSON(options) });
  return authed<Passkey>("POST", "/auth/passkeys", { credential: JSON.stringify(credential) });
}

// closed, timed out or refused by the person: the browser says no more than that
export const cancelled = (e: unknown) => e instanceof DOMException && (e.name === "NotAllowedError" || e.name === "AbortError");
export const alreadyHere = (e: unknown) => e instanceof DOMException && e.name === "InvalidStateError";
export const wants = (e: unknown, what: "password_needed" | "sign_in_again" | "wrong_password") => e instanceof ApiError && e.detail === what;

// The page after sign-in that offers one (/passkey) shows again in 90 days, on this browser
const askedKey = "rayume:passkey-asked";
const ASK_AGAIN = 90 * 24 * 60 * 60 * 1000;
export const dontAsk = () => {
  try {
    localStorage.setItem(askedKey, String(Date.now()));
  } catch {}
};
// where a sign-in goes: by the offer, when this browser may get one
export function afterSignIn(to: string) {
  if (to.startsWith("/passkey")) return to; // a provider's sign-in that failed on its way there
  try {
    if (!passkeysWork() || Date.now() - Number(localStorage.getItem(askedKey)) < ASK_AGAIN) return to;
  } catch {
    return to;
  }
  return `/passkey?${new URLSearchParams({ redirect_to: to })}`;
}
