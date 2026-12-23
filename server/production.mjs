import { createReadStream, readFileSync, readdirSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isIP } from "node:net";
import fastify from "fastify";
import pg from "pg";
import { createApp } from "./app.mjs";
import { socialAuth } from "./oauth.ts";

export const origin = "https://skullybonesgame.com";
const host = new URL(origin).hostname;
const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const types = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".ico": "image/vnd.microsoft.icon",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

export function required(key) {
  const value = process.env[key];
  if (!value || value.trim() !== value)
    throw Error("Missing or invalid " + key);
  return value;
}

/** Fix the database and principal per service. Never accept a general connection URL. */
export function pool(role) {
  const max = { game: 5, reports: 2, mail: 1 }[role];
  if (!max) throw Error("Unknown database role");
  const client = new pg.Pool({
    host: "db",
    port: 5432,
    database: "postgres",
    user: "skully_" + role,
    password: required(role.toUpperCase() + "_PASS"),
    ssl: false,
    max,
    connectionTimeoutMillis: 4000,
    statement_timeout: 10000,
  });
  client.on("error", () => console.error("Database connection interrupted"));
  return client;
}

/** Single replica, behind the dedicated connector. Ignore forwarded host and X-Forwarded-For. */
function ingress(app) {
  const buckets = new Map();
  let minute = 0;
  app.addHook("onRequest", async (req, reply) => {
    reply
      .header("cache-control", "no-store")
      .header("x-content-type-options", "nosniff")
      .header("referrer-policy", "no-referrer")
      .header(
        "content-security-policy",
        "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'",
      );
    const path = req.url.split("?")[0];
    if (
      req.headers.host === "www." + host &&
      ["GET", "HEAD"].includes(req.method)
    )
      return reply.redirect(origin + "/", 308);
    if (req.headers.host !== host)
      return reply.code(421).send({ error: "Unknown host" });
    if (req.url === "/api/v1/health" && req.ip === "127.0.0.1") return;
    const now = Math.floor(Date.now() / 60000);
    if (now !== minute) {
      minute = now;
      buckets.clear();
    }
    const ip = req.headers["cf-connecting-ip"];
    const address = typeof ip === "string" && isIP(ip) ? ip : req.ip;
    const key =
      (path.startsWith("/auth/") || path.startsWith("/api/v1/auth/")
        ? "auth:"
        : "all:") + address;
    const n = buckets.get(key) ?? 0;
    if (
      (!n && buckets.size >= 10000) ||
      n >= (key.startsWith("auth:") ? 30 : 600)
    )
      return reply
        .code(429)
        .header("retry-after", "60")
        .send({ error: "Too many requests" });
    buckets.set(key, n + 1);
  });
}

/** Only regular public assets discovered at startup can be streamed. Admin HTML stays behind authorization. */
export function productionApp({
  db,
  reports,
  adminAccountId,
  send = fetch,
  appleEnabled = false,
}) {
  const oauth = socialAuth(db, origin, "http://auth:9999", {
    send,
    production: true,
    appleEnabled,
  });
  const app = createApp(
    fastify,
    {
      origin,
      db,
      reports,
      adminAccountId,
      verify: oauth.verify,
      appleEnabled,
      adminPage: readFileSync(join(dist, "admin.html"), "utf8"),
    },
    ingress,
  );
  oauth.mount(app);
  const index = readFileSync(join(dist, "index.html"), "utf8");
  app.get("/", async (_, reply) =>
    reply.type("text/html; charset=utf-8").send(index),
  );
  app.get("/index.html", async (_, reply) => reply.redirect("/"));
  app.get("/admin.html", async (_, reply) => reply.redirect("/admin"));
  const assets = new Map();
  for (const item of readdirSync(dist, {
    recursive: true,
    withFileTypes: true,
  })) {
    if (!item.isFile()) continue;
    const file = join(item.parentPath, item.name);
    const path = "/" + file.slice(dist.length);
    const type = types[extname(file)];
    if (
      type &&
      (path === "/apple-sign-in.png" ||
        path === "/apple-touch-icon.png" ||
        path === "/favicon.ico" ||
        path === "/skully-bones-share.jpg" ||
        path.startsWith("/assets/") ||
        /\.(webp|svg)$/.test(path))
    )
      assets.set(path, { file, type });
  }
  app.setNotFoundHandler(async (req, reply) => {
    const path = req.url.split("?")[0];
    const asset = assets.get(path);
    if (!asset || !["GET", "HEAD"].includes(req.method))
      return reply.code(404).send({ error: "Not found" });
    return reply
      .type(asset.type)
      .header(
        "cache-control",
        path.startsWith("/assets/")
          ? "public, max-age=31536000, immutable"
          : "public, max-age=3600",
      )
      .send(createReadStream(asset.file));
  });
  return app;
}
