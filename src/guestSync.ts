import { deviceLabels } from "./device.ts";
import { api, scheduleDelivery, type Profile } from "./api.ts";
import { openActivity } from "./activity.ts";
import { finished } from "./game.ts";
import type { Frame, Move } from "./replay.ts";

type Transport = ReturnType<ReturnType<typeof api>["forPlayer"]>;

/** A request is successful only after its IndexedDB transaction commits. */
function meta<T>(
  db: IDBDatabase,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
) {
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction("meta", "readwrite");
    const result = operation(tx.objectStore("meta"));
    tx.oncomplete = () => resolve(result.result);
    tx.onabort = () => reject(tx.error);
  });
}

/** Replay pending commands separately from event upload. A conflicting
 * branch stays local for review without blocking other attempts. */
async function checkpoints(db: IDBDatabase, remote: Transport) {
  const pending: Frame[] = await meta(db, (s) =>
    s.getAll(IDBKeyRange.bound("sync:", "sync;")),
  );
  let conflict = false;
  for (const frame of pending) {
    const key = "revision:" + frame.attempt;
    const revision = (await meta(db, (s) => s.get(key))) ?? 0;
    try {
      let next: number | undefined;
      if (frame.outcome === "won") await remote.complete(frame);
      else if (frame.outcome === "playing")
        next = (await remote.save(frame, revision)).revision;
      else await remote.discard(frame, revision);
      await meta(db, (s) => {
        if (next === undefined) s.delete(key);
        else s.put(next, key);
        return s.delete("sync:" + frame.attempt);
      });
    } catch (error) {
      if ((error as { status?: number }).status !== 409) throw error;
      conflict = true;
    }
  }
  return conflict;
}

/** Serialize tabs and replay interrupted saves before accepting another batch.
 * A bounded drain gives long offline histories time to yield between uploads. */
export async function synchronize(db: IDBDatabase, remote: Transport) {
  return navigator.locks.request("sync:" + db.name, async () => {
    await checkpoints(db, remote);
    let count = 0;
    for (let i = 0; i < 10; i++) {
      const n = await remote.flush(db);
      count += n;
      if (n < 50) break;
    }
    if (await checkpoints(db, remote))
      throw Error("A conflicting save remains on this device");
    return count;
  });
}

/** Explicit local preview only. The ordinary game never contacts the API.
 * Isolate playtest data and preserve every pre-existing offline save. */
export function previewGuest() {
  if (
    location.hostname !== "127.0.0.1" ||
    new URLSearchParams(location.search).get("sync") !== "guest"
  )
    return;
  try {
    const key = "skully-local-preview-guest";
    const id = localStorage.getItem(key) ?? crypto.randomUUID();
    localStorage.setItem(key, id);
    return id;
  } catch {
    return;
  }
}

/** Start on the first committed move, or resume a durable outbox after reload.
 * Presence belongs to this tab, never to the old sessions in a recovered journal. */
export function guestRecorder(
  guest: string,
  session: string,
  active: () => boolean,
  owner?: Profile,
) {
  const client = api();
  const labels = deviceLabels(navigator.userAgent, navigator.maxTouchPoints);
  let transport: Promise<Transport> | undefined;
  let last = -Infinity;
  let pending = false;
  let generation = 0;
  const playing = () => active() && performance.now() - last < 120000;
  const failed = (error: unknown) =>
    console.warn("Sync pending. Progress is saved locally.", error);
  function connect() {
    if (owner) return (transport ??= Promise.resolve(client.forPlayer(owner)));
    return (transport ??= client
      .register(guest)
      .then((owner) => {
        if (owner.kind !== "guest" || owner.id !== guest)
          throw Error("Unexpected guest");
        return client.forPlayer(owner);
      })
      .catch((error) => {
        transport = undefined;
        throw error;
      }));
  }
  const ready = openActivity(guest)
    .then(async (db) => {
      const delivery = scheduleDelivery(
        {
          heartbeat: async (id) => (await connect()).heartbeat(id, labels),
          flush: async () => {
            const current = generation;
            const count = await synchronize(db, await connect());
            pending = generation !== current || count >= 500;
            return count;
          },
        },
        db,
        session,
        playing,
        failed,
        () => pending,
      );
      const tx = db.transaction(["events", "meta"]);
      const events = tx.objectStore("events").index("pending").count(1);
      const commands = tx
        .objectStore("meta")
        .count(IDBKeyRange.bound("sync:", "sync;"));
      tx.oncomplete = () => {
        if (events.result || commands.result) {
          pending = true;
          void delivery.flush().catch(failed);
        }
      };
      return delivery;
    })
    .catch((error) => {
      failed(error);
      return undefined;
    });
  return (move: Move) => {
    // The recorder may be recovering a journal left by a prior visit.
    const live = move.session === session;
    const entering =
      live && (move.action === "start" || move.action === "resume");
    if (live && move.action !== "pause") last = performance.now();
    generation++;
    pending = true;
    if (
      entering ||
      !live ||
      move.action === "pause" ||
      move.action === "restart" ||
      move.action === "leave" ||
      finished(move.board)
    ) {
      void ready
        .then(async (delivery) => {
          if (!delivery) return;
          if (entering) delivery.heartbeat();
          await delivery.flush();
          // An overlapping upload may have captured only earlier moves.
          if (pending && navigator.onLine) await delivery.flush();
        })
        .catch(failed);
    }
  };
}
