import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { origin } from "../server/production.mjs";

export const apple = "https://appleid.apple.com";
export const callback = "/auth/v1/callback";

/** Disposable Supabase stand-in. No credential, request or mailbox leaves this test. */
export async function appleAuth(db) {
  const id = randomUUID();
  await db.addAccount(id);
  const email = "test-flight@privaterelay.appleid.com";
  const user = {
    id,
    email,
    email_confirmed_at: new Date().toISOString(),
    app_metadata: { provider: "apple" },
    identities: [
      {
        provider: "apple",
        identity_data: { email, email_verified: true, sub: randomUUID() },
      },
    ],
  };
  const states = new Map(),
    codes = new Map();
  const stats = { callbacks: 0, refresh: 0, logout: 0 };
  async function send(input, options) {
    const url = new URL(input),
      query = url.searchParams;
    assert.equal(url.origin, "http://auth:9999");
    switch (url.pathname) {
      case "/authorize": {
        assert.equal(query.get("provider"), "apple");
        assert.equal(query.get("code_challenge_method"), "s256");
        assert.equal(
          query.get("redirect_to"),
          origin + "/api/v1/auth/callback",
        );
        const state = randomUUID();
        states.set(state, query.get("code_challenge"));
        return Response.redirect(
          apple +
            "/auth/authorize?" +
            new URLSearchParams({
              client_id: "com.skullybonesgame.web",
              response_mode: "form_post",
              redirect_uri: origin + callback,
              state,
            }),
        );
      }
      case "/callback": {
        stats.callbacks++;
        assert.equal(options.method, "POST");
        const params = new URLSearchParams(options.body);
        assert.deepEqual([...params.keys()].sort(), ["code", "state"]);
        const state = params.get("state"),
          challenge = states.get(state);
        if (!challenge || params.get("code") !== "accepted")
          return new Response(null, { status: 400 });
        states.delete(state);
        const code = randomUUID();
        codes.set(code, challenge);
        return Response.redirect(origin + "/api/v1/auth/callback?code=" + code);
      }
      case "/token": {
        const body = JSON.parse(options.body);
        if (query.get("grant_type") === "pkce") {
          const challenge = codes.get(body.auth_code);
          codes.delete(body.auth_code);
          assert.equal(
            createHash("sha256").update(body.code_verifier).digest("base64url"),
            challenge,
          );
        } else {
          assert.equal(query.get("grant_type"), "refresh_token");
          assert.equal(body.refresh_token, "private-refresh");
          stats.refresh++;
        }
        return Response.json({
          access_token: "private-access",
          refresh_token: "private-refresh",
          expires_in: 3600,
        });
      }
      case "/user":
        assert.equal(options.headers.authorization, "Bearer private-access");
        return Response.json(user);
      case "/logout":
        stats.logout++;
        return Response.json({});
      default:
        throw Error("Unexpected test request");
    }
  }
  return { user, stats, send };
}
