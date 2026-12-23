import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import {
  candidate,
  checkClient,
  reminders,
} from "../deploy/local/apple-client.mjs";

test("Mac client check validates signature, origin, key ID and expiry with disposable keys", () => {
  const key = () =>
    generateKeyPairSync("ec", { namedCurve: "prime256v1" }).privateKey;
  const first = key(),
    now = 1800000000;
  const text = candidate(first, "test", "fixture", now);
  const end = checkClient(text, first, "test", "fixture", now);
  assert.equal(end - now, 180 * 86400);
  assert.throws(() => checkClient(text, key(), "test", "fixture", now));
  assert.throws(() => checkClient(text, first, "test", "wrong", now));
  assert.throws(() => checkClient(text, first, "test", "fixture", end));
  assert.throws(() =>
    checkClient(
      text.replace("https://skully", "https://apple-test.skully"),
      first,
      "test",
      "fixture",
      now,
    ),
  );
});
test("Mac renewal calendar contains two alerts and no credentials", () => {
  const calendar = reminders(
    Date.parse("2027-06-21T15:58:46Z") / 1000,
    1800000000,
  );
  assert.match(calendar, /DTSTART:20270522T155846Z/);
  assert.match(calendar, /DTSTART:20270614T155846Z/);
  assert.equal(calendar.match(/BEGIN:VALARM/g).length, 2);
  assert.doesNotMatch(calendar, /CLIENT_SECRET|PRIVATE KEY/);
});
