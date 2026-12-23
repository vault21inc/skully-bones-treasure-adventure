import { finished, type Run } from "./game.ts";
import {
  nextFrame,
  snapshot,
  type Frame,
  type Move,
  type Action,
} from "./replay.ts";

/** Open only the local activity database. Campaign storage remains independent. */
export function openActivity(profile?: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(
      profile ? "skully-activity-" + profile : "skully-activity",
      1,
    );
    request.onupgradeneeded = () => {
      const db = request.result;
      db.createObjectStore("meta");
      const rows = db.createObjectStore("events", { autoIncrement: true });
      rows.createIndex("id", "id", { unique: true });
      rows.createIndex("attempt", "attempt");
      rows.createIndex("pending", "pending");
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

/** Serialize identity creation, sequence allocation and pending delivery in one
 * transaction. Independent tabs can never claim the same sequence number. */
export function append(
  db: IDBDatabase,
  move: Move,
  previous?: string,
  profile?: string,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["meta", "events"], "readwrite");
    const meta = tx.objectStore("meta"),
      events = tx.objectStore("events");
    const known = events.index("id").getKey(move.id);
    const owner = meta.get("guest"),
      head = meta.get(move.scope);
    let id: string;
    head.onsuccess = () => {
      if (known.result !== undefined) {
        id = move.id;
        return;
      }
      if (profile && owner.result && owner.result !== profile) {
        tx.abort();
        return;
      }
      const guest = owner.result ?? profile ?? crypto.randomUUID();
      if (!owner.result) meta.add(guest, "guest");
      const frame = nextFrame(guest, head.result, move, previous);
      id = frame.id;
      events.add({ ...frame, pending: 1 });
      meta.put(frame, move.scope);
    };
    tx.oncomplete = () => resolve(id);
    tx.onabort = () =>
      reject(tx.error ?? Error("Activity transaction aborted"));
  });
}

/** Read a bounded page of newest local positions or one complete attempt.
 * Reversing insertion order keeps clock changes from hiding the newest move. */
export function readActivity(
  db: IDBDatabase,
  attempt?: string,
): Promise<Frame[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction("events"),
      store = tx.objectStore("events");
    const rows: Frame[] = [];
    const cursor = attempt
      ? store.index("attempt").openCursor(attempt)
      : store.openCursor(null, "prev");
    cursor.onsuccess = () => {
      const row = cursor.result;
      if (!row) return;
      rows.push(row.value);
      if (attempt || rows.length < 1000) row.continue();
    };
    tx.oncomplete = () => resolve(rows);
    tx.onabort = () => reject(tx.error);
  });
}

/** Send a small batch through a caller-provided transport. No transport is enabled
 * during local testing. Only acknowledged IDs from this batch leave the queue.
 * The local viewer keeps its copy. A lost reply retries the same event IDs. */
export async function deliverBatch(
  db: IDBDatabase,
  send: (frames: Frame[]) => Promise<string[]>,
  checkpoint = false,
) {
  const pending = await new Promise<(Frame & { pending: number })[]>(
    (resolve, reject) => {
      const tx = db.transaction("events");
      const request = tx.objectStore("events").index("pending").getAll(1, 50);
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    },
  );
  if (!pending.length) return 0;
  const frames = pending.map(({ pending, ...frame }) => frame);
  const accepted = new Set(await send(structuredClone(frames)));
  const confirmed = frames.filter((frame) => accepted.has(frame.id));
  if (!confirmed.length) return 0;
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(
        checkpoint ? ["events", "meta"] : ["events"],
        "readwrite",
      ),
      store = tx.objectStore("events");
    for (const frame of confirmed) {
      const key = store.index("id").getKey(frame.id);
      key.onsuccess = () => {
        if (key.result === undefined) return;
        store.put(frame, key.result);
        // Commit the next save operation with its acknowledgement. Reloading
        // between upload and confirmation must not lose a completed puzzle.
        if (checkpoint && frame.scope === "campaign") {
          tx.objectStore("meta").put(frame, "sync:" + frame.attempt);
        }
      };
    }
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
  return confirmed.length;
}

/** Record only after entering a board. Track time between actions up to 30s
 * of inactivity and exclude hidden tabs. Storage errors never block input. */
export function recorder(
  scope: string,
  profile?: string,
  onRecorded?: (move: Move) => void,
  sessionId?: string,
) {
  type Entry = { move: Move; previous?: string };
  const key = "skully-pending-" + (profile ? profile + "-" : "") + scope;
  let session: string | undefined,
    previous: string | undefined,
    last: number | undefined;
  let db: Promise<IDBDatabase> | undefined,
    disabled = false,
    writing = false;
  let pending: Entry[] = [];
  try {
    pending = JSON.parse(sessionStorage.getItem(key) ?? "[]");
    if (!Array.isArray(pending)) pending = [];
  } catch {
    pending = [];
  }

  /** Keep only uncommitted moves across navigation. IndexedDB deduplicates
   * when the old page committed a move just before it disappeared. */
  function journal() {
    try {
      if (pending.length) sessionStorage.setItem(key, JSON.stringify(pending));
      else sessionStorage.removeItem(key);
    } catch {
      /* IndexedDB still works in some storage-restricted contexts. */
    }
  }
  /** Drain in order, preserving the journal on a storage error. */
  async function flush() {
    if (writing || disabled) return;
    writing = true;
    try {
      const database = await (db ??= openActivity(profile));
      while (pending.length) {
        const entry = pending[0];
        await append(database, entry.move, entry.previous, profile);
        pending.shift();
        journal();
        onRecorded?.(entry.move);
      }
    } catch (error) {
      fail(error);
    } finally {
      writing = false;
    }
  }
  if (pending.length) void flush();
  /** Snapshot before later actions mutate the run. Only the short journal
   * is synchronous, never a database read or a network request. */
  return function capture(
    run: Run,
    action: Action,
    cell?: number,
    solveMs?: number,
  ) {
    if (disabled || (!session && action !== "start" && action !== "resume"))
      return;
    if ((action === "resume" || action === "pause") && finished(run)) return;
    try {
      session ??= sessionId ?? crypto.randomUUID();
      const now = performance.now();
      const activeMs =
        last === undefined || action === "start" || action === "resume"
          ? 0
          : Math.min(30000, Math.round(now - last));
      last = action === "pause" ? undefined : now;
      const move = {
        id: crypto.randomUUID(),
        scope,
        session,
        action,
        cell,
        at: new Date().toISOString(),
        activeMs,
        solveMs,
        board: snapshot(run),
      };
      pending.push({ move, previous });
      previous = move.id;
      journal();
      void flush();
    } catch (error) {
      fail(error);
    }
  };
  /** Stop repeated failures for this page while keeping the game playable. */
  function fail(error: unknown) {
    disabled = true;
    console.warn("Local activity recording unavailable", error);
  }
}
