import { ApiError } from "../../../lib/auth";

// what went wrong when the API couldn't say anything more specific about the fields
export function failure(e: unknown) {
  if (!(e instanceof ApiError) || e.status === 0) return "We couldn't reach Rayume. Check your connection and try again.";
  if (e.status === 429) {
    const minutes = e.retryAfter && Math.ceil(e.retryAfter / 60);
    if (!minutes) return "Too many tries from here. Wait a bit and try again.";
    return `Too many tries from here. Try again in ${minutes === 1 ? "a minute" : minutes >= 60 ? "an hour" : `${minutes} minutes`}.`;
  }
  return "Something broke on our side. Try again in a moment.";
}

// A 422's first field (FastAPI's detail is [{loc: ["body", field], ...}]) and what to say under it. The
// browser lets through emails the API refuses (a@b), and a reserved username only fails on the API.
const fieldMessages: Record<string, string> = {
  email: "That email doesn't look right. Check it for typos.",
  username: "That username isn't available. Try another.",
  password: "Use 8 to 128 characters.",
  name: "Tell us what to call you, in up to 100 characters.",
};

export function badField(e: unknown): [field: string, message: string] | undefined {
  if (!(e instanceof ApiError) || e.status !== 422 || !Array.isArray(e.detail)) return;
  const field = e.detail[0]?.loc?.[1];
  return field in fieldMessages ? [field, fieldMessages[field]] : undefined;
}
