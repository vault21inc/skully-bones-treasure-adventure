import { createHash, randomBytes } from "node:crypto";
import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import {
  OriginalProviderRequired,
  signedIn,
  type Account,
  type Verify,
} from "./identity.ts";
import { uuid, Problem, type Store } from "./core.ts";

type Provider = Account["provider"];
const appleOrigin = "https://appleid.apple.com";
const appleFlow = "__Host-skully-apple-flow";
const flow = "__Host-skully-flow",
  login = "__Host-skully-login";
const random = () => randomBytes(32).toString("base64url");
const hash = (s: string) => createHash("sha256").update(s).digest("base64url");
const cookie = (key: string, value = "", seconds = 0) =>
  key +
  "=" +
  value +
  "; Path=/; Secure; HttpOnly; SameSite=" +
  (key === appleFlow ? "None" : "Lax") +
  "; Max-Age=" +
  seconds;

/** Only accept one server-generated opaque handle per cookie name. */
function read(raw: string, key: string) {
  const parts = raw
    .split(";")
    .map((x) => x.trim())
    .filter((x) => x.startsWith(key + "="));
  const value = parts[0]?.slice(key.length + 1);
  const valid = key === appleFlow ? /^[\w-]{43}\.[\w-]{43}$/ : /^[\w-]{43}$/;
  return parts.length === 1 && valid.test(value) ? value : "";
}

/** Connect the private Auth API to a single game origin. The browser receives
 * neither the Supabase session nor provider tokens. Only the callback provisions players. */
export function socialAuth(
  db: Store,
  origin: string,
  auth: string,
  { send = fetch, production = false, appleEnabled = false } = {},
) {
  const sessions = production ? "game_login.sessions" : "local_login.sessions";
  const callback = origin + "/api/v1/auth/callback";
  const request = (path: string, options: RequestInit = {}) =>
    send(auth + path, {
      ...options,
      redirect: "manual",
      signal: AbortSignal.timeout(10000),
    });
  const bearer = (token: string) => ({ authorization: "Bearer " + token });
  async function exchange(grant: string, body: object) {
    const res = await request("/token?grant_type=" + grant, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if ([400, 401, 403].includes(res.status)) return null;
    if (!res.ok) throw new Problem(503, "Login unavailable");
    const { access_token, refresh_token, expires_in } = await res.json();
    if (!access_token || !refresh_token || !(expires_in > 0))
      throw Error("Missing tokens");
    return {
      access_token,
      refresh_token,
      expires: new Date(Date.now() + expires_in * 1000),
    };
  }
  /** Trust only the identity returned by private Auth for this provider.
   * A relay address is valid. Never use a submitted Apple name or email as proof. */
  async function identity(token: string, provider: Provider): Promise<Account> {
    const res = await request("/user", { headers: bearer(token) });
    if (!res.ok) throw new Problem(401, "Invalid login");
    const user = await res.json();
    const identities = Array.isArray(user.identities) ? user.identities : [];
    const matches = identities.filter(
      (item: { provider: string }) => item.provider === provider,
    );
    const data = matches[0]?.identity_data;
    // app_metadata.provider may refer to the first identity. Bind this flow
    // to its own verified identity and check the stored provider under lock.
    const linkedIdentities =
      identities.length === 2 &&
      identities.some(
        (item: { provider: string }) =>
          item.provider === (provider === "apple" ? "google" : "apple"),
      );
    if (
      (!linkedIdentities &&
        (identities.length !== 1 ||
          user.app_metadata?.provider !== provider)) ||
      matches.length !== 1 ||
      !user.email_confirmed_at ||
      typeof user.email !== "string" ||
      !user.email ||
      data?.email !== user.email ||
      ![true, "true"].includes(data.email_verified)
    )
      throw new Problem(401, "Verified provider identity required");
    return {
      accountId: uuid(user.id),
      linkedIdentities,
      provider,
      displayName:
        typeof data.full_name === "string" ? data.full_name : undefined,
      verifiedEmail: user.email,
    };
  }
  // Serialize refresh-token rotation across tabs. Expired credentials cannot
  // create players or cause another first-visit notification.
  const verify: Verify = async (raw) => {
    const id = read(raw, login);
    if (!id) return null;
    const digest = hash(id);
    return db.transaction(async (tx) => {
      const [session] = (
        await tx.query(
          `SELECT *,last_seen<=now()-interval '30 days' AS idle FROM ${sessions} WHERE digest=$1 FOR UPDATE`,
          [digest],
        )
      ).rows;
      if (!session) return null;
      const forget = async () => {
        await tx.query(`DELETE FROM ${sessions} WHERE digest=$1`, [digest]);
        return null;
      };
      // Only the pre-003, Google-only schema lacks the provider column.
      const provider = session.provider ?? (appleEnabled ? null : "google");
      if (
        session.idle ||
        (provider !== "google" && !(appleEnabled && provider === "apple"))
      )
        return forget();
      if (+session.expires_at <= Date.now() + 60000) {
        const tokens = await exchange("refresh_token", {
          refresh_token: session.refresh_token,
        });
        if (!tokens) return forget();
        let account;
        try {
          account = await identity(tokens.access_token, provider);
        } catch (error) {
          if (error instanceof Problem && error.statusCode === 401)
            return forget();
          throw error;
        }
        if (account.accountId !== session.account_id) return forget();
        await tx.query(
          `UPDATE ${sessions} SET access_token=$2,refresh_token=$3,expires_at=$4,last_seen=now() WHERE digest=$1`,
          [digest, tokens.access_token, tokens.refresh_token, tokens.expires],
        );
        return account;
      }
      await tx.query(`UPDATE ${sessions} SET last_seen=now() WHERE digest=$1`, [
        digest,
      ]);
      return { accountId: session.account_id, provider };
    });
  };
  const handle = (req: FastifyRequest) =>
    hash(read(req.headers.cookie ?? "", login));
  function mount(app: FastifyInstance) {
    // Extend the browser lifetime only on successful authenticated game requests.
    app.addHook("onSend", async (req, reply, payload) => {
      const id = read(req.headers.cookie ?? "", login);
      if (
        id &&
        reply.statusCode === 200 &&
        req.url.startsWith("/api/v1/") &&
        !req.url.startsWith("/api/v1/auth/")
      )
        reply.header("set-cookie", cookie(login, id, 2592000));
      return payload;
    });
    /** Bind the start route, Auth redirect and PKCE secret to the same provider. */
    function start(provider: Provider) {
      app.post("/api/v1/auth/" + provider, async (_, reply) => {
        const verifier = random();
        const query = new URLSearchParams({
          provider,
          redirect_to: callback,
          code_challenge: hash(verifier),
          code_challenge_method: "s256",
          scopes: provider === "apple" ? "email name" : "openid",
        });
        const res = await request("/authorize?" + query, {
          headers: { referer: callback },
        });
        const destination = res.headers.get("location");
        if (!destination || res.status < 300 || res.status >= 400)
          throw new Problem(502, "Login unavailable");
        const url = new URL(destination);
        if (
          url.username ||
          url.password ||
          url.origin !==
            (provider === "apple" ? appleOrigin : "https://accounts.google.com")
        )
          throw new Problem(502, "Unexpected login destination");
        if (provider === "apple") {
          const state = url.searchParams.get("state");
          if (
            !state ||
            url.pathname !== "/auth/authorize" ||
            (production &&
              url.searchParams.get("client_id") !==
                "com.skullybonesgame.web") ||
            url.searchParams.get("response_mode") !== "form_post" ||
            url.searchParams.get("redirect_uri") !==
              origin + "/auth/v1/callback"
          )
            throw new Problem(502, "Invalid Apple configuration");
          reply.header("set-cookie", [
            cookie(flow),
            cookie(appleFlow, verifier + "." + hash(state), 300),
          ]);
        } else {
          reply.header(
            "set-cookie",
            appleEnabled
              ? [cookie(appleFlow), cookie(flow, verifier, 300)]
              : cookie(flow, verifier, 300),
          );
        }
        return { url: url.href };
      });
    }
    start("google");

    /** Keep the Auth redirect and token exchange private. Apple returns a cross-site
     * form, so only its short-lived flow cookie uses SameSite=None. */
    async function finish(
      provider: Provider,
      req: FastifyRequest,
      reply: FastifyReply,
      query: URLSearchParams,
    ) {
      const apple = provider === "apple";
      const key = apple ? appleFlow : flow;
      const [verifier, binding] = read(req.headers.cookie ?? "", key).split(
        ".",
      );
      reply
        .header("referrer-policy", "no-referrer")
        .header("set-cookie", cookie(key));
      const redirect = (result: string) =>
        reply.redirect("/?login=" + result, apple ? 303 : 302);
      const state = query.get("state");
      if (
        !verifier ||
        (apple && (!state || hash(state) !== binding)) ||
        ["state", "code", "error"].some((name) => query.getAll(name).length > 1)
      )
        return redirect("failed");
      if (query.has("error"))
        return redirect(
          ["access_denied", "user_cancelled_authorize"].includes(
            query.get("error")!,
          )
            ? "cancelled"
            : "failed",
        );
      const externalCode = query.get("code");
      if (!state || !externalCode) return redirect("failed");
      try {
        const fields = new URLSearchParams({ state, code: externalCode });
        const response = apple
          ? await request("/callback", {
              method: "POST",
              headers: {
                referer: callback,
                "content-type": "application/x-www-form-urlencoded",
              },
              body: fields.toString(),
            })
          : await request("/callback?" + fields, {
              headers: { referer: callback },
            });
        const target = new URL(response.headers.get("location") ?? "");
        const code = target.searchParams.get("code");
        if (
          response.status < 300 ||
          response.status >= 400 ||
          target.origin + target.pathname !== callback ||
          !code ||
          target.searchParams.getAll("code").length !== 1 ||
          target.searchParams.has("error")
        )
          throw Error();
        const tokens = await exchange("pkce", {
          auth_code: code,
          code_verifier: verifier,
        });
        if (!tokens) throw Error();
        const account = await identity(tokens.access_token, provider);
        const id = random();
        await db.transaction(async (tx) => {
          await signedIn(tx, account, appleEnabled);
          await tx.query(
            `DELETE FROM ${sessions} WHERE digest=$1 OR last_seen<=now()-interval '30 days'`,
            [handle(req)],
          );
          // Keep Google-only installations compatible with migration 002.
          await tx.query(
            `INSERT INTO ${sessions}(digest,account_id,access_token,refresh_token,expires_at${appleEnabled ? ",provider" : ""}) VALUES($1,$2,$3,$4,$5${appleEnabled ? ",$6" : ""})`,
            [
              hash(id),
              account.accountId,
              tokens.access_token,
              tokens.refresh_token,
              tokens.expires,
              ...(appleEnabled ? [provider] : []),
            ],
          );
        });
        reply.header("set-cookie", cookie(login, id, 2592000));
        return redirect("success");
      } catch (error) {
        if (error instanceof OriginalProviderRequired)
          return redirect("use-" + error.provider);
        return redirect("failed");
      }
    }
    app.get("/auth/v1/callback", (req, reply) =>
      finish("google", req, reply, new URL(req.url, origin).searchParams),
    );
    if (appleEnabled) {
      start("apple");
      // Scope the form parser to this one route. Game writes remain JSON-only.
      app.register(async (scope) => {
        scope.addContentTypeParser(
          "application/x-www-form-urlencoded",
          { parseAs: "string" },
          (_req, body, done) => done(null, new URLSearchParams(String(body))),
        );
        scope.post(
          "/auth/v1/callback",
          { bodyLimit: 16384 },
          async (req, reply) => {
            if (
              req.headers.origin !== appleOrigin ||
              !(req.body instanceof URLSearchParams)
            )
              throw new Problem(403, "Invalid Apple callback");
            return finish("apple", req, reply, req.body);
          },
        );
      });
    }
    app.post("/api/v1/auth/logout", async (req, reply) => {
      const [session] = (
        await db.query(
          `DELETE FROM ${sessions} WHERE digest=$1 RETURNING access_token`,
          [handle(req)],
        )
      ).rows;
      reply.header("set-cookie", [
        cookie(login),
        cookie(flow),
        ...(appleEnabled ? [cookie(appleFlow)] : []),
      ]);
      if (session)
        await request("/logout?scope=local", {
          method: "POST",
          headers: bearer(session.access_token),
        }).catch(() => {});
      return { ok: true };
    });
  }
  return { mount, verify };
}
