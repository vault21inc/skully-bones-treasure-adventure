/** Mac-only maintenance for the web client. Never emit tokens or replace
 * an existing file. The signing key remains outside the checkout. */
import { createPrivateKey, createPublicKey, sign, verify } from "node:crypto";
import { lstatSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const service = "com.skullybonesgame.web";
const audience = "https://appleid.apple.com";
const game = "https://skullybonesgame.com";
const day = 86400;
const encode = (value) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");
const decode = (value) => JSON.parse(Buffer.from(value, "base64url"));
const stamp = (seconds) =>
  new Date(seconds * 1000)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(".000", "");

function privateFile(file) {
  const info = lstatSync(file);
  if (
    !info.isFile() ||
    info.uid !== process.getuid() ||
    (info.mode & 0o777) !== 0o600
  )
    throw Error("Check private file permissions");
  return readFileSync(file, "utf8");
}

/** Produce a candidate for offline inspection. Deployment is a separate step. */
export function candidate(key, team, kid, now) {
  const header = encode({ alg: "ES256", kid });
  const payload = encode({
    iss: team,
    sub: service,
    aud: audience,
    iat: now,
    exp: now + 180 * day,
  });
  const data = header + "." + payload;
  const signature = sign("sha256", Buffer.from(data), {
    key,
    dsaEncoding: "ieee-p1363",
  });
  return `APPLE_SERVICES_ID=${service}\nAPPLE_GAME_ORIGIN=${game}\nAPPLE_CLIENT_SECRET=${data}.${signature.toString("base64url")}\n`;
}

/** Validate the production client against the local signing key and return expiry only. */
export function checkClient(text, key, team, kid, now) {
  const lines = text.trim().split("\n");
  const values = Object.fromEntries(lines.map((line) => line.split("=")));
  const [header, body, sig, ...extra] = values.APPLE_CLIENT_SECRET.split(".");
  const claims = decode(body),
    meta = decode(header);
  if (
    lines.length !== 3 ||
    lines.some((line) => line.split("=").length !== 2) ||
    values.APPLE_SERVICES_ID !== service ||
    values.APPLE_GAME_ORIGIN !== game ||
    extra.length ||
    key.asymmetricKeyDetails?.namedCurve !== "prime256v1" ||
    meta.alg !== "ES256" ||
    meta.kid !== kid ||
    claims.iss !== team ||
    claims.sub !== service ||
    claims.aud !== audience ||
    !Number.isSafeInteger(claims.iat) ||
    !Number.isSafeInteger(claims.exp) ||
    claims.iat > now ||
    claims.exp <= now ||
    claims.exp - claims.iat > 180 * day ||
    !verify(
      "sha256",
      Buffer.from(header + "." + body),
      { key: createPublicKey(key), dsaEncoding: "ieee-p1363" },
      Buffer.from(sig, "base64url"),
    )
  )
    throw Error("Invalid Apple client");
  return claims.exp;
}

/** Two calendar events for this specific credential. No private data or network calls. */
export function reminders(expiry, now) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Skully Bones//Web Auth//EN",
  ];
  for (const days of [30, 7]) {
    const start = expiry - days * day;
    const title =
      days === 30
        ? "Renew Skully Bones Apple sign-in secret"
        : "Confirm Skully Bones Apple renewal";
    lines.push(
      "BEGIN:VEVENT",
      `UID:apple-${expiry}-${days}@skullybonesgame.com`,
      "DTSTAMP:" + stamp(now),
      "DTSTART:" + stamp(start),
      "DTEND:" + stamp(start + 900),
      "SUMMARY:" + title,
      "DESCRIPTION:Apple web client expires " + stamp(expiry) + ".",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "TRIGGER:PT0S",
      "DESCRIPTION:" + title,
      "END:VALARM",
      "END:VEVENT",
    );
  }
  return [...lines, "END:VCALENDAR", ""].join("\r\n");
}

function main() {
  const [, , action, filename] = process.argv;
  const dir = join(homedir(), ".skully-bones", "apple");
  const kid = "M8JN3KJWPF",
    team = "8YF25K9B99";
  const now = Math.floor(Date.now() / 1000);
  const key = createPrivateKey(
    privateFile(join(dir, "AuthKey_" + kid + ".p8")),
  );
  if (
    !["check", "renew", "calendar"].includes(action) ||
    (filename && !/^[a-zA-Z0-9_-]+\.env$/.test(filename)) ||
    (action === "renew" && filename)
  )
    throw Error();
  const text =
    action === "renew"
      ? candidate(key, team, kid, now)
      : privateFile(join(dir, filename ?? "client.env"));
  const end = checkClient(text, key, team, kid, now);
  const date = new Date(end * 1000).toISOString();
  console.log("Verified Apple web client. Expires", date);
  if (action !== "check") {
    const name =
      action === "renew"
        ? "client-" + date.slice(0, 10) + ".env"
        : "apple-renewal-" + date.slice(0, 10) + ".ics";
    writeFileSync(
      join(dir, name),
      action === "renew" ? text : reminders(end, now),
      { mode: 0o600, flag: "wx" },
    );
    console.log("Created", name);
  }
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  try {
    main();
  } catch {
    console.error(
      "Check the Apple file, permissions, expiry and output name. Existing files are preserved.",
    );
    process.exitCode = 1;
  }
}
