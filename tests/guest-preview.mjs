import fastify from "fastify";
import { preview } from "vite";
import { pathToFileURL } from "node:url";
import { createApp } from "../server/app.mjs";
import { localDatabase } from "./local-db.mjs";

/** Serve the built game and the actual guest API on one loopback origin.
 * There is no production DSN, OAuth handler, administrator or mail transport. */
export async function guestPreview(port = 4179) {
  const db = await localDatabase();
  const host = "127.0.0.1",
    origin = "http://" + host + ":" + port;
  const app = createApp(fastify, { db, origin, localPreview: true });
  let server;
  async function close() {
    if (server) await server.close();
    await app.close();
    await db.close();
  }
  try {
    await app.ready();
    server = await preview({
      configFile: false,
      envFile: false,
      preview: { host, port, strictPort: true },
      plugins: [
        {
          name: "skully-local-api",
          configurePreviewServer(vite) {
            vite.middlewares.use((req, res, next) => {
              if (req.headers.host !== host + ":" + port) {
                res.statusCode = 403;
                res.end();
                return;
              }
              if (req.url.startsWith("/api/") || req.url.startsWith("/admin"))
                app.routing(req, res);
              else next();
            });
          },
        },
      ],
    });
    return { origin, db, close };
  } catch (error) {
    await close();
    throw error;
  }
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const server = await guestPreview();
  console.log(
    "Disposable guest preview. Open in a fresh private browser window.\n" +
      server.origin +
      "/?sync=guest",
  );
  for (const signal of ["SIGINT", "SIGTERM"])
    process.once(signal, () => void server.close());
}
