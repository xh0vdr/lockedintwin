/** Shown whenever the app can't reach its data. Never show the raw error instead. */
export const OUTAGE_MESSAGE =
  "Can't reach LOCKEDIN right now. Check your internet, or try again in a minute.";

const SESSION_CHECK_MESSAGE =
  "Couldn't confirm your sign-in. Try again in a minute, or log out and back in.";

// Browser and server fetch failures, Cloudflare "error code: 1016"-style bodies,
// HTML gateway pages, and a database that is still starting up.
const CONNECTION_PATTERN =
  /failed to fetch|fetch failed|load failed|networkerror|network request failed|network connection lost|error code:?\s*\d{3,4}|<!doctype|<html|bad gateway|service unavailable|gateway time-?out|connection (refused|timed out|terminated)|upstream (connect|request)|could not (connect to|query) the database|database system is (starting|shutting)|can't reach lockedin/i;

const CONNECTION_CODES = new Set(["PGRST000", "PGRST001", "PGRST002", "PGRST003", "57P03"]);

function read(error: unknown, key: string): unknown {
  return typeof error === "object" && error !== null
    ? (error as Record<string, unknown>)[key]
    : undefined;
}

function messageOf(error: unknown): string {
  if (typeof error === "string") return error;
  const message = read(error, "message");
  return typeof message === "string" ? message : "";
}

/** True when the request never got a real answer, as opposed to being refused. */
export function isConnectionError(error: unknown): boolean {
  if (!error) return false;
  const code = read(error, "code");
  if (typeof code === "string" && CONNECTION_CODES.has(code)) return true;
  const status = read(error, "status");
  if (typeof status === "number" && status >= 502) return true;
  return CONNECTION_PATTERN.test(messageOf(error));
}

/** Text that is safe to show a user for any caught error. */
export function friendlyError(error: unknown, fallback = "Something went wrong. Try again."): string {
  if (isConnectionError(error)) return OUTAGE_MESSAGE;
  const message = messageOf(error).trim();
  if (message === "Unauthorized: Invalid token") return SESSION_CHECK_MESSAGE;
  return message || fallback;
}
