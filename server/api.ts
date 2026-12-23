import { snapshot, heat } from "./analytics.ts";
import { dashboard } from "./dashboard.ts";
import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { Problem, uuid, one, type Db, type Store } from "./core.ts";
import {
  credential,
  register,
  identify,
  clearGuest,
  type Owner,
  type Verify,
} from "./identity.ts";
import { receiveActivity } from "./activity.mjs";
import { recentSignIns } from "./reports.mjs";
import { gameState, writeRun, balance, closeRun } from "./progress.ts";
import { goods, prices } from "../src/trade.ts";
import { changeCrew, crewState } from "./crews.ts";

type Options = {
  db: Store;
  origin: string;
  verify?: Verify;
  adminAccountId?: string;
  reports?: Db;
  adminPage?: string;
  localPreview?: boolean;
  appleEnabled?: boolean;
};
type Request = FastifyRequest<{
  Body: Record<string, unknown>;
  Params: Record<string, string>;
}>;
type Handler = (
  db: Db,
  owner: Owner,
  req: Request,
  reply: FastifyReply,
  isAdmin: boolean,
) => Promise<unknown>;
const root = "/api/v1";
const id = { type: "string", format: "uuid" };
const text = { type: "string", minLength: 1, maxLength: 80 };
const body = (properties: Record<string, unknown>) => ({
  body: {
    type: "object",
    required: Object.keys(properties),
    additionalProperties: false,
    properties,
  },
});

/** Register the versioned same-origin API without binding a port or accessing credentials.
 * The trusted account verifier and reporting connection are absent in guest-only mode. */
export function routes(app: FastifyInstance, options: Options) {
  const { origin, db, verify, adminAccountId, reports } = options;
  const local =
    options.localPreview && /^http:\/\/127\.0\.0\.1:\d+$/.test(origin);
  if (
    new URL(origin).origin !== origin ||
    (!local && !origin.startsWith("https://"))
  )
    throw Error("Expected HTTPS game origin");
  if (adminAccountId) uuid(adminAccountId);
  // Cookies span ports. The disposable and persistent previews use different databases.
  const guestName = local && verify ? "__Host-skully-local-guest" : undefined;
  const account = (req: FastifyRequest) =>
    verify?.(req.headers.cookie ?? "") ?? null;
  // Advertise the server capability only to guests, including their first registration.
  const profile = (owner: Owner) =>
    options.appleEnabled && owner.kind === "guest"
      ? { ...owner, appleSignIn: true }
      : owner;
  app.addHook("onRequest", async (req, reply) => {
    reply.header("cache-control", "no-store");
    // Only Apple's form return may cross origins. The handler also checks
    // the initiating browser's state and exchanges its private PKCE verifier.
    if (
      options.appleEnabled &&
      req.method === "POST" &&
      req.url === "/auth/v1/callback" &&
      req.headers.origin === "https://appleid.apple.com"
    )
      return;
    if (
      req.method !== "GET" &&
      req.method !== "HEAD" &&
      req.headers.origin !== origin
    )
      throw new Problem(403, "Game origin required");
  });
  app.setErrorHandler(
    (error: Error & { code?: string; statusCode?: number }, request, reply) => {
      if (
        error instanceof Problem &&
        [401, 403].includes(error.statusCode) &&
        request.url.startsWith("/admin") &&
        request.headers.accept?.includes("text/html")
      ) {
        return reply
          .code(error.statusCode)
          .type("text/html; charset=utf-8")
          .header(
            "content-security-policy",
            "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
          )
          .header("referrer-policy", "no-referrer")
          .send(
            '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><title>Skully Bones · Owner access</title><h1>Administrator access required</h1><p>Sign in with the owner’s Google account, then select Dashboard on the game menu.</p><a href="/">Open Skully Bones</a>',
          );
      }
      if (error instanceof Problem)
        return reply.code(error.statusCode).send({ error: error.message });
      if (
        ["23505", "23503", "P0001", "40001", "40P01"].includes(error.code ?? "")
      )
        return reply.code(409).send({ error: "Conflicting operation" });
      if (
        error.code === "P0002" ||
        error.code === "22003" ||
        (error.statusCode && error.statusCode < 500)
      ) {
        return reply
          .code(error.statusCode ?? 400)
          .send({ error: "Invalid request" });
      }
      return reply.code(503).send({ error: "Service unavailable" });
    },
  );
  app.get(root + "/health", async () => {
    const row = await one(
      db,
      "SELECT to_regprocedure('private.heartbeat(uuid,uuid)') IS NOT NULL AS ready",
    );
    if (!row.ready) throw new Problem(503, "Database unavailable");
    return { status: "ok" };
  });
  app.post(
    root + "/guests",
    { schema: body({ guestId: id }) },
    async (req: Request, reply) => {
      const guest = uuid(req.body.guestId),
        cookie = req.headers.cookie ?? "";
      if (await account(req))
        throw new Problem(409, "Account already signed in");
      if (credential(cookie, guestName)) {
        const owner = await identify(db, cookie, null, false, guestName);
        if (owner.id !== guest) throw new Problem(409, "Guest mismatch");
        return profile(owner);
      }
      const result = await db.transaction((tx) =>
        register(tx, guest, guestName),
      );
      reply.header("set-cookie", result.cookie).code(201);
      return profile(result.owner);
    },
  );
  // Require the client to name the expected local profile on writes. A stale tab
  // cannot silently upload to a different cookie owner after an account switch.
  function player(handler: Handler) {
    return async (req: Request, reply: FastifyReply) => {
      const session = await account(req),
        write = req.method !== "GET" && req.method !== "HEAD";
      return db.transaction(async (tx) => {
        const owner = await identify(
          tx,
          req.headers.cookie ?? "",
          session,
          write,
          guestName,
        );
        if (
          (write || req.headers["x-skully-player"] !== undefined) &&
          req.headers["x-skully-player"] !== owner.playerId
        )
          throw new Problem(409, "Player changed");
        return handler(
          tx,
          owner,
          req,
          reply,
          Boolean(
            reports &&
            session?.provider === "google" &&
            session.accountId === adminAccountId,
          ),
        );
      });
    };
  }
  app.get(
    root + "/me",
    player(async (tx, o, _req, _reply, isAdmin) => {
      if (o.kind === "guest") return profile(o);
      const { hasCrew } = await one(
        tx,
        `SELECT EXISTS (SELECT FROM game_crew.memberships WHERE player_id=$1) AS "hasCrew"`,
        o.playerId,
      );
      return { ...o, hasCrew, ...(isAdmin && { admin: true }) };
    }),
  );
  const pirate = {
    nickname: { type: "string", minLength: 1, maxLength: 14 },
    avatar: { type: "integer", minimum: 0, maximum: 3 },
  };
  app.get(
    root + "/crew",
    player((tx, owner) => crewState(tx, owner)),
  );
  app.get(
    root + "/crew/:crewId",
    player((tx, owner, req) => crewState(tx, owner, uuid(req.params.crewId))),
  );
  const code = { type: "string", pattern: "^[A-HJ-NP-Z2-9]{12}$" };
  const crewActions = {
    create: {
      ...pirate,
      name: { type: "string", minLength: 1, maxLength: 20 },
    },
    preview: { code },
    join: { ...pirate, code },
    profile: { ...pirate, crewId: id },
    invite: { crewId: id },
    revoke: { crewId: id },
    leave: { crewId: id },
  };
  for (const action of Object.keys(
    crewActions,
  ) as (keyof typeof crewActions)[]) {
    app.post(
      root + "/crew/" + action,
      { schema: body(crewActions[action]) },
      player((tx, owner, req) => changeCrew(tx, owner, action, req.body)),
    );
  }
  app.patch(
    root + "/me",
    { schema: body({ displayName: text }) },
    player(async (tx, o, r) => {
      const displayName = String(r.body.displayName).trim();
      if (!displayName || /[\u0000-\u001f]/.test(displayName))
        throw new Problem(400, "Invalid nickname");
      await tx.query("UPDATE private.players SET display_name=$2 WHERE id=$1", [
        o.playerId,
        displayName,
      ]);
      return { ...o, displayName };
    }),
  );
  app.patch(
    root + "/me/preferences",
    { schema: body({ chatter: { type: "boolean" } }) },
    player(async (tx, o, r) =>
      one(
        tx,
        "INSERT INTO private.player_preferences(player_id,chatter) VALUES ($1,$2) ON CONFLICT(player_id) DO UPDATE SET chatter=excluded.chatter RETURNING chatter",
        o.playerId,
        r.body.chatter,
      ),
    ),
  );
  app.post(
    root + "/activity/batch",
    {
      schema: body({
        events: {
          type: "array",
          minItems: 1,
          maxItems: 50,
          items: { type: "object" },
        },
      }),
    },
    player(async (tx, o, r) => {
      if (
        o.kind === "account" &&
        (r.body.events as { guest: string }[]).some(
          (event) => event.guest !== o.playerId,
        )
      )
        throw new Problem(409, "Queue owner mismatch");
      try {
        return { accepted: await receiveActivity(tx, o, r.body.events) };
      } catch (error) {
        if (
          error instanceof RangeError ||
          (error instanceof Error &&
            /^(Invalid |Duplicate event)/.test(error.message))
        )
          throw new Problem(400, "Invalid activity");
        throw error;
      }
    }),
  );
  app.post(
    root + "/sessions/heartbeat",
    {
      schema: {
        body: {
          type: "object",
          additionalProperties: false,
          required: ["sessionId"],
          properties: {
            sessionId: id,
            device: text,
            browser: text,
            os: text,
            version: text,
          },
        },
      },
    },
    player(async (tx, o, r) => {
      await tx.query("SELECT private.heartbeat($1,$2)", [
        o.playerId,
        uuid(r.body.sessionId),
      ]);
      const { device, browser, os, version } = r.body;
      if (device || browser || os || version)
        await tx.query(
          `UPDATE private.play_sessions SET device=coalesce(device,$3),browser=coalesce(browser,$4),os=coalesce(os,$5),game_version=coalesce(game_version,$6) WHERE player_id=$1 AND id=$2`,
          [
            o.playerId,
            r.body.sessionId,
            device ?? null,
            browser ?? null,
            os ?? null,
            version ?? null,
          ],
        );
      return { status: "playing" };
    }),
  );
  app.post(
    root + "/sessions/end",
    { schema: body({ sessionId: id }) },
    player(async (tx, o, r) => {
      await one(
        tx,
        "UPDATE private.play_sessions SET ended_at=coalesce(ended_at,greatest(started_at,now())) WHERE player_id=$1 AND id=$2 RETURNING id",
        o.playerId,
        uuid(r.body.sessionId),
      );
      return { status: "ended" };
    }),
  );
  app.get(
    root + "/game/state",
    player(async (tx, o) => gameState(tx, o.playerId)),
  );
  app.post(
    root + "/game/saves/:attemptId/close",
    {
      schema: body({
        lastEventId: id,
        revision: { type: "integer", minimum: 0, maximum: 2147483647 },
      }),
    },
    player(async (tx, o, r) =>
      closeRun(
        tx,
        o.playerId,
        uuid(r.params.attemptId),
        uuid(r.body.lastEventId),
        Number(r.body.revision),
      ),
    ),
  );
  app.put(
    root + "/game/saves/:attemptId",
    {
      schema: body({
        lastEventId: id,
        revision: { type: "integer", minimum: 0, maximum: 2147483647 },
      }),
    },
    player(async (tx, o, r) =>
      writeRun(
        tx,
        o.playerId,
        uuid(r.params.attemptId),
        uuid(r.body.lastEventId),
        Number(r.body.revision),
      ),
    ),
  );
  app.post(
    root + "/game/attempts/:attemptId/complete",
    { schema: body({ lastEventId: id }) },
    player(async (tx, o, r) =>
      writeRun(
        tx,
        o.playerId,
        uuid(r.params.attemptId),
        uuid(r.body.lastEventId),
      ),
    ),
  );
  app.post(
    root + "/shop/purchases",
    { schema: body({ operationId: id, itemId: text }) },
    player(async (tx, o, r) => {
      if (o.kind !== "account") throw new Problem(403, "Account required");
      const item = goods.find((g) => g.id === r.body.itemId);
      if (!item) throw new Problem(400, "Unknown item");
      const operationId = uuid(r.body.operationId);
      await tx.query("SELECT private.buy($1,$2,$3,$4)", [
        o.playerId,
        operationId,
        item.id,
        prices[item.slot],
      ]);
      return { operationId, ...(await balance(tx, o.playerId)) };
    }),
  );
  app.post(
    root + "/auth/link-guest",
    {
      schema: body({ guestId: id, confirm: { type: "boolean", const: true } }),
    },
    async (r: Request, reply) => {
      const session = await account(r),
        cookie = r.headers.cookie ?? "",
        proof = credential(cookie, guestName);
      if (!session || !proof || proof.guest !== r.body.guestId)
        throw new Problem(403, "Both identities required");
      const owner = await db.transaction(async (tx) => {
        const current = await identify(tx, cookie, session, false, guestName);
        if (current.playerId !== r.headers["x-skully-player"])
          throw new Problem(409, "Player changed");
        await tx.query("SELECT private.link_guest($1,decode($2,'hex'),$3,$4)", [
          proof.guest,
          proof.digest,
          session.accountId,
          session.displayName ?? null,
        ]);
        return current;
      });
      reply.header("set-cookie", clearGuest(guestName));
      return owner;
    },
  );
  /** Authorize every report independently of the dashboard UI. */
  function report(
    read: (
      db: Db,
      req: Request,
      admin: { role: string; accountId: string },
      reply: FastifyReply,
    ) => Promise<unknown>,
  ) {
    return async (req: Request, reply: FastifyReply) => {
      const user = await account(req);
      if (
        !reports ||
        !adminAccountId ||
        user?.provider !== "google" ||
        user.accountId !== adminAccountId
      )
        throw new Problem(403, "Administrator required");
      await identify(db, "", user, false);
      return read(
        reports,
        req,
        { role: "admin", accountId: adminAccountId },
        reply,
      );
    };
  }
  const page = report(async (conn, r, _, reply) => {
    if (options.adminPage) {
      if (r.params.accountId) uuid(r.params.accountId);
      if (r.params.playerId) uuid(r.params.playerId);
      return reply
        .type("text/html; charset=utf-8")
        .header("referrer-policy", "no-referrer")
        .header(
          "content-security-policy",
          "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
        )
        .send(options.adminPage);
    }
    const html = await dashboard(conn, r.params.accountId, r.params.playerId);
    reply
      .type("text/html; charset=utf-8")
      .header(
        "content-security-policy",
        "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
      );
    return html;
  });
  app.get("/admin", page);
  app.get("/admin/accounts/:accountId", page);
  app.get("/admin/players/:playerId", page);
  const admin = root + "/admin";
  app.get(
    admin + "/snapshot",
    report((conn, _, user) => snapshot(conn, user.accountId)),
  );
  app.get(
    admin + "/heat/:id",
    report((conn, r) => heat(conn, uuid(r.params.id))),
  );
  app.get(
    admin + "/sign-ins",
    report((conn, _, user) => recentSignIns(conn, user)),
  );
  app.get(
    admin + "/overview",
    report((conn) =>
      one(
        conn,
        `SELECT count(*)::int AS players,
 count(*) FILTER(WHERE presence='playing')::int AS playing,
 count(*) FILTER(WHERE presence='recent')::int AS recent FROM private.presence`,
      ),
    ),
  );
  app.get(
    admin + "/players",
    report(
      async (conn) =>
        (
          await conn.query(`SELECT p.id,p.display_name,p.auth_user_id IS NOT NULL AS registered,
 s.presence,s.heartbeat_at,p.last_seen FROM private.players p JOIN private.presence s ON s.player_id=p.id
 ORDER BY p.last_seen DESC NULLS LAST,p.id LIMIT 100`)
        ).rows,
    ),
  );
  app.get(
    admin + "/players/:id",
    report((conn, r) =>
      one(
        conn,
        `SELECT p.id,p.display_name,p.registered_at,p.created_at,p.last_seen,s.presence,
 (SELECT count(*)::int FROM private.play_sessions WHERE player_id=p.id) AS sessions,
 (SELECT count(*)::int FROM private.player_progress WHERE player_id=p.id) AS maps_won,
 (SELECT coalesce(sum(active_ms),0) FROM private.activity WHERE player_id=p.id) AS active_ms
 FROM private.players p JOIN private.presence s ON s.player_id=p.id WHERE p.id=$1`,
        uuid(r.params.id),
      ),
    ),
  );
  app.get(
    admin + "/players/:id/sessions",
    report(
      async (conn, r) =>
        (
          await conn.query(
            `SELECT s.id,s.started_at,s.ended_at,s.heartbeat_at,
       s.device,s.browser,s.os,s.game_version,
       count(e.id)::int AS events,count(DISTINCT e.attempt)::int AS attempts,
       coalesce(sum(e.active_ms),0)::bigint AS active_ms,
       max(e.occurred_at) AS last_action
       FROM (SELECT * FROM private.play_sessions WHERE player_id=$1 ORDER BY started_at DESC,id LIMIT 100) s
       LEFT JOIN private.activity e ON e.session_id=s.id AND e.player_id=s.player_id
       GROUP BY s.id,s.started_at,s.ended_at,s.heartbeat_at,s.device,s.browser,s.os,s.game_version
       ORDER BY s.started_at DESC,s.id`,
            [uuid(r.params.id)],
          )
        ).rows,
    ),
  );
  app.get(
    admin + "/players/:id/attempts",
    report(
      async (conn, r) =>
        (
          await conn.query(
            `SELECT a.map_id,a.layout_version,a.mode,a.stars,s.*
 FROM private.puzzle_attempts a JOIN private.attempt_summary s ON s.attempt=a.id
 WHERE a.player_id=$1 ORDER BY s.received DESC,a.id LIMIT 100`,
            [uuid(r.params.id)],
          )
        ).rows,
    ),
  );
  app.get(
    admin + "/attempts/:id/replay",
    report(async (conn, r) => {
      const after = (r.query as { after?: string }).after ?? "-1";
      if (
        typeof after !== "string" ||
        !/^(-1|[0-9]{1,10})$/.test(after) ||
        Number(after) > 2147483647
      )
        throw new Problem(400, "Invalid cursor");
      const { rows } = await conn.query(
        "SELECT payload FROM private.activity WHERE attempt=$1 AND sequence>$2 ORDER BY sequence LIMIT 501",
        [uuid(r.params.id), Number(after)],
      );
      const frames = rows.slice(0, 500).map((row) => row.payload);
      return {
        frames,
        next: rows.length > 500 ? frames.at(-1).sequence : null,
      };
    }),
  );
  app.get(
    admin + "/maps",
    report(
      async (conn) =>
        (
          await conn.query(`SELECT a.map_id,a.layout_version,a.mode,
 count(*)::int AS attempts,count(*) FILTER(WHERE a.stars>0)::int AS confirmed_wins,
 avg(s.active_ms) AS avg_active_ms,avg(s.hints) AS avg_hints,
 count(*) FILTER(WHERE s.outcome='restart')::int AS restarts
 FROM private.puzzle_attempts a JOIN private.attempt_summary s ON s.attempt=a.id
 GROUP BY a.map_id,a.layout_version,a.mode ORDER BY a.map_id,a.layout_version,a.mode`)
        ).rows,
    ),
  );
}
