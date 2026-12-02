const BASE = "http://local.invalid";

/**
 * Only same-site relative paths are allowed as post-login redirect targets.
 * Control characters and backslashes are rejected because browsers strip or
 * reinterpret them ("/\t/evil.com" becomes "//evil.com").
 */
export function safeNext(raw: unknown): string {
  const next = typeof raw === "string" ? raw : "";
  if (!next.startsWith("/")) return "/me";
  for (const ch of next) {
    const code = ch.charCodeAt(0);
    if (code < 0x20 || code === 0x7f || ch === "\\") return "/me";
  }
  try {
    const url = new URL(next, BASE);
    return url.origin === BASE ? url.pathname + url.search : "/me";
  } catch {
    return "/me";
  }
}
