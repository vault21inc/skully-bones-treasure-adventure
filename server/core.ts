/** A transaction always runs on one connection, including the authorization check. */
export type Db = {
  query(
    sql: string,
    values?: unknown[],
  ): Promise<{ rows: Record<string, any>[] }>;
};
export type Store = Db & {
  transaction<T>(work: (db: Db) => Promise<T>): Promise<T>;
};

/** Only intentional, non-sensitive errors cross the HTTP boundary. */
export class Problem extends Error {
  statusCode: number;
  constructor(status: number, message: string) {
    super(message);
    this.statusCode = status;
  }
}

/** Require canonical browser IDs before passing URL or body values to PostgreSQL. */
export function uuid(value: unknown): string {
  if (
    typeof value !== "string" ||
    !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(value)
  )
    throw new Problem(400, "Invalid identifier");
  return value;
}

/** Read a singleton without exposing database diagnostics to the caller. */
export async function one(db: Db, sql: string, ...args: unknown[]) {
  const [row] = (await db.query(sql, args)).rows;
  if (!row) throw new Problem(404, "Not found");
  return row;
}
