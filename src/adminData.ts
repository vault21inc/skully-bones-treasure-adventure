export type Player = {
  id: string;
  name: string;
  account: string | null;
  owner: boolean;
  created_at: string;
  last_seen: string | null;
  presence: string;
  heartbeat_at: string | null;
  email: string | null;
  first_login: string | null;
  login: string | null;
  provider: string | null;
};
export type Session = {
  id: string;
  player_id: string;
  device: string;
  os: string;
  browser: string;
  started_at: string;
  ended_at: string | null;
  last_action: string | null;
  ms: number;
  attempts: string[] | null;
};
export type Attempt = {
  id: string;
  player_id: string;
  started_at: string;
  last_action: string;
  received: string;
  map: number;
  outcome: string;
  hints: number;
  paid_hints: number;
  misses: number;
  undos: number;
  marks: number;
  ms: number;
  version: number;
  mode: string;
  stars: number | null;
  action: string;
  session_id: string;
  assisted: boolean;
  lives: number;
  finds: number;
};
export type Notice = {
  account_id: string;
  name: string;
  email: string;
  status: string;
  first_seen: string;
  mail_attempts: number;
  mail_error: string | null;
  retry_at: string;
  sent_at: string | null;
};
export type Snapshot = {
  players: Player[];
  sessions: Session[];
  attempts: Attempt[];
  notifications: Notice[];
};
export const esc = (v: unknown) =>
  String(v ?? "—")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
export const el = (id: string) => document.getElementById(id)!;
export const input = (id: string) => el(id) as HTMLInputElement;
export const date = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";
export function duration(ms: number) {
  const sec = Math.round(ms / 1000);
  return sec >= 3600
    ? Math.floor(sec / 3600) + "h " + Math.floor((sec % 3600) / 60) + "m"
    : Math.floor(sec / 60) + "m " + (sec % 60) + "s";
}
export function day(d: Date) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export const mapKey = (a: Attempt) =>
  a.map + " · v" + a.version + " · " + a.mode;
export const won = (a: Attempt) => Number(a.stars) > 0;
export const unique = (rows: { player_id: string }[]) =>
  new Set(rows.map((r) => r.player_id)).size;
export const total = (rows: { ms: number }[]) =>
  rows.reduce((sum, r) => sum + r.ms, 0);
export const rate = (n: number, d: number) =>
  d ? Math.round((n * 100) / d) + "% (" + n + "/" + d + ")" : "—";
export function group<T>(rows: T[], key: (r: T) => string) {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const k = key(row);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(row);
  }
  return [...groups];
}
/** Preserve HTTP status so access loss clears private views even on a poll. */
export async function report<T>(path: string, signal: AbortSignal): Promise<T> {
  const r = await fetch("/api/v1/admin/" + path, {
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
  });
  if (!r.ok)
    throw Object.assign(Error("Report unavailable"), { status: r.status });
  return r.json();
}
