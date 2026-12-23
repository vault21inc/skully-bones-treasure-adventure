export type CrewEntry = { code?: string; signInMessage?: string };

export function normalizeCode(value: string) {
  return value.toUpperCase().replace(/[\s-]/g, "");
}

export function validCode(value: string) {
  return /^[A-HJ-NP-Z2-9]{12}$/.test(value);
}

// The query opens the game even in an existing tab. The invitation itself
// stays in the fragment, outside the initial HTTP request and provider URL.
export function inviteLink(origin: string, code: string) {
  return `${origin}/?join#${code}`;
}

export function crewEntry(
  url: URL,
  remembered: string | null,
): CrewEntry | undefined {
  if (url.searchParams.has("join")) {
    const code = normalizeCode(url.hash.slice(1));
    return { code: validCode(code) ? code : "" };
  }
  if (url.searchParams.has("login") && remembered) {
    if (validCode(remembered)) return { code: remembered };
    if (remembered === "1" && url.searchParams.get("login") === "success")
      return {};
  }
}
