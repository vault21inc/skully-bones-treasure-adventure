import assert from "node:assert/strict";
import test from "node:test";
import { crewEntry, inviteLink } from "../src/invitation.ts";

const origin = "https://example.com";
const code = "ABCDEFGHJKLM";

test("the invitation stays out of the request and takes priority over an old sign-in", () => {
  const url = new URL(inviteLink(origin, "abcd-efgh-jklm"));
  assert.equal(url.pathname + url.search, "/?join");
  assert.deepEqual(crewEntry(url, "1"), { code });
  for (const bad of ["", "broken", "abcd-efgh-0Ilm", code + "2"]) {
    assert.deepEqual(crewEntry(new URL(inviteLink(origin, bad)), null), {
      code: "",
    });
  }
});

test("only a sign-in return resumes a pending invitation, including a retry", () => {
  for (const result of [
    "success",
    "cancelled",
    "failed",
    "use-google",
    "use-apple",
  ]) {
    const callback = new URL("/?login=" + result, origin);
    assert.deepEqual(crewEntry(callback, code), { code });
    assert.deepEqual(
      crewEntry(callback, "1"),
      result === "success" ? {} : undefined,
    );
    assert.equal(crewEntry(callback, "bad"), undefined);
  }
  assert.equal(crewEntry(new URL(origin), code), undefined);
  assert.equal(crewEntry(new URL("/#" + code, origin), null), undefined);
});
