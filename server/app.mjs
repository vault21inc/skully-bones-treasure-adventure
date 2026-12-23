import { routes } from "./api.ts";

/** Construct an unbound Fastify application for either HTTP injection or a deployment host. */
export function createApp(fastify, options, beforeRoutes) {
  const app = fastify({
    bodyLimit: 524288,
    requestTimeout: 15000,
    ajv: {
      customOptions: {
        removeAdditional: false,
        coerceTypes: false,
        useDefaults: false,
      },
    },
  });
  beforeRoutes?.(app);
  routes(app, options);
  return app;
}

/** Keep transaction statements on one checked-out pg client. Discard broken connections. */
export function store(pool) {
  return {
    query: (sql, args) => pool.query(sql, args),
    async transaction(work) {
      const client = await pool.connect();
      let discard = false;
      try {
        await client.query("BEGIN");
        const result = await work(client);
        await client.query("COMMIT");
        return result;
      } catch (error) {
        try {
          await client.query("ROLLBACK");
        } catch {
          discard = true;
        }
        throw error;
      } finally {
        client.release(discard);
      }
    },
  };
}
