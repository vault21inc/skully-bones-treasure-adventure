import { deliverBatch } from "./activity.ts";
import type { Frame } from "./replay.ts";
import type { CrewState, Invitation, Pirate } from "./standings.ts";

export type Profile = {
  admin?: boolean;
  appleSignIn?: boolean;
  hasCrew?: boolean;
  kind: "guest" | "account";
  id: string;
  playerId: string;
  displayName: string;
};

/** Resolve the queue key once. Logged-in devices must never inherit a guest's outbox. */
export function queueKey(owner: Profile) {
  return owner.kind === "guest" ? owner.id : owner.playerId;
}

/** Create an opt-in transport. Importing the module never starts a timer or request. */
export function api(send: typeof fetch = fetch) {
  async function request(
    path: string,
    body?: unknown,
    owner?: Profile,
    method = body ? "POST" : "GET",
  ) {
    const headers: Record<string, string> = {};
    if (body) headers["content-type"] = "application/json";
    if (owner) headers["x-skully-player"] = owner.playerId;
    const response = await send("/api/v1/" + path, {
      method,
      headers,
      body: JSON.stringify(body),
      credentials: "same-origin",
      mode: "same-origin",
      // WebKit can send Origin: null on writes under the page's no-referrer
      // policy. Supply only the site origin, never the page path or query.
      referrerPolicy: body ? "strict-origin" : "no-referrer",
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok)
      throw Object.assign(new Error("Game API request failed"), {
        status: response.status,
      });
    return response.json();
  }
  return {
    register: (guestId: string): Promise<Profile> =>
      request("guests", { guestId }),
    me: (): Promise<Profile> => request("me"),
    signIn: (provider: "google" | "apple"): Promise<{ url: string }> =>
      request("auth/" + provider, {}),
    logout: () => request("auth/logout", {}),
    forPlayer(profile: Profile) {
      const owner = { ...profile };
      const post = (path: string, data: unknown) => request(path, data, owner);
      async function upload(events: Frame[]): Promise<string[]> {
        if (events.some((frame) => frame.guest !== queueKey(owner)))
          throw Error("Queue owner mismatch");
        const result = await post("activity/batch", { events });
        if (!Array.isArray(result.accepted))
          throw Error("Missing acknowledgements");
        return result.accepted;
      }
      return {
        upload,
        linkGuest: (guestId: string) =>
          post("auth/link-guest", { guestId, confirm: true }),
        flush: (db: IDBDatabase) => deliverBatch(db, upload, true),
        heartbeat: (
          sessionId: string,
          labels?: { device: string; os: string; browser: string },
        ) => post("sessions/heartbeat", { sessionId, ...labels }),
        end: (sessionId: string) => post("sessions/end", { sessionId }),
        save: (frame: Frame, revision: number) =>
          request(
            "game/saves/" + encodeURIComponent(frame.attempt),
            { lastEventId: frame.id, revision },
            owner,
            "PUT",
          ),
        discard: (frame: Frame, revision: number) =>
          request(
            "game/saves/" + encodeURIComponent(frame.attempt) + "/close",
            { lastEventId: frame.id, revision },
            owner,
          ),
        complete: (frame: Frame) =>
          post(
            "game/attempts/" + encodeURIComponent(frame.attempt) + "/complete",
            { lastEventId: frame.id },
          ),
        buy: (itemId: string, operationId: string) =>
          post("shop/purchases", { itemId, operationId }),
        state: () => request("game/state", undefined, owner),
        crew: (id?: string): Promise<CrewState> =>
          request(
            id ? "crew/" + encodeURIComponent(id) : "crew",
            undefined,
            owner,
          ),
        previewInvite: (code: string): Promise<Invitation> =>
          post("crew/preview", { code }),
        createCrew: (name: string, pirate: Pirate): Promise<CrewState> =>
          post("crew/create", { name, ...pirate }),
        joinCrew: (code: string, pirate: Pirate): Promise<CrewState> =>
          post("crew/join", { code, ...pirate }),
        editPirate: (crewId: string, pirate: Pirate): Promise<CrewState> =>
          post("crew/profile", { crewId, ...pirate }),
        invite: (crewId: string): Promise<{ code: string }> =>
          post("crew/invite", { crewId }),
        revokeInvite: (crewId: string): Promise<CrewState> =>
          post("crew/revoke", { crewId }),
        leaveCrew: (crewId: string): Promise<CrewState> =>
          post("crew/leave", { crewId }),
      };
    },
  };
}

/** Explicitly attach delivery to one open board. The game remains offline until a caller opts in.
 * Call the returned flush on completion or purchase and stop on identity change.
 * Heartbeats are never queued. Pending events survive failed or overlapping deliveries. */
export function scheduleDelivery(
  transport: Pick<
    ReturnType<ReturnType<typeof api>["forPlayer"]>,
    "flush" | "heartbeat"
  >,
  db: IDBDatabase,
  sessionId: string,
  isPlaying: () => boolean,
  onError: (error: unknown) => void,
  hasPending: () => boolean = () => false,
) {
  let stopped = false;
  let flight: Promise<number> | undefined;
  function flush(): Promise<number> {
    if (stopped || !navigator.onLine) return Promise.resolve(0);
    if (flight) return flight;
    flight = transport.flush(db).finally(() => {
      flight = undefined;
    });
    return flight;
  }
  function send() {
    if (!document.hidden && (isPlaying() || hasPending()))
      void flush().catch(onError);
  }
  function heartbeat() {
    if (!stopped && !document.hidden && navigator.onLine && isPlaying())
      void transport.heartbeat(sessionId).catch(onError);
  }
  function reconnect() {
    send();
    heartbeat();
  }
  const uploads = window.setInterval(send, 10000),
    presence = window.setInterval(heartbeat, 60000);
  window.addEventListener("online", reconnect);
  document.addEventListener("visibilitychange", reconnect);
  reconnect();
  return {
    flush,
    heartbeat,
    stop() {
      stopped = true;
      window.clearInterval(uploads);
      window.clearInterval(presence);
      window.removeEventListener("online", reconnect);
      document.removeEventListener("visibilitychange", reconnect);
    },
  };
}
