import test from "node:test";
import assert from "node:assert/strict";
import { api, queueKey } from "../src/api.ts";
import { load, save } from "../src/save.ts";

test("queue and expected player stay bound across account changes", async () => {
  const owner = {
    kind: "guest",
    id: crypto.randomUUID(),
    playerId: crypto.randomUUID(),
  };
  const profile = queueKey(owner),
    expected = owner.playerId;
  let calls = 0;
  const client = api(async (url, options) => {
    calls++;
    assert.equal(url, "/api/v1/activity/batch");
    assert.equal(options.headers["x-skully-player"], expected);
    assert.equal(options.credentials, "same-origin");
    assert.equal(options.mode, "same-origin");
    assert.equal(options.referrerPolicy, "strict-origin");
    assert.equal(options.redirect, "error");
    return Response.json({ accepted: ["a"] });
  }).forPlayer(owner);
  owner.playerId = crypto.randomUUID();
  owner.kind = "account";
  assert.equal(queueKey(owner), owner.playerId);
  await assert.rejects(
    client.upload([{ id: "b", guest: queueKey(owner) }]),
    /mismatch/,
  );
  assert.deepEqual(await client.upload([{ id: "a", guest: profile }]), ["a"]);
  assert.equal(calls, 1);
});
test("cloud conflicts surface to the browser without automatic overwrite", async () => {
  const client = api(async () => new Response(null, { status: 409 })).forPlayer(
    { kind: "guest", id: "a", playerId: "b" },
  );
  await assert.rejects(client.save({ attempt: "run", id: "c" }, 1), {
    status: 409,
  });
});
test("campaign saves stay separate for the legacy guest and each new profile", () => {
  const storage = new Map();
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key) => storage.get(key),
      setItem: (key, value) => storage.set(key, value),
    },
  });
  try {
    const a = load("A");
    a.shipName = "Pearl";
    assert.ok(save(a, "A"));
    assert.equal(load("A").shipName, "Pearl");
    assert.equal(load("B").shipName, "");
    assert.equal(load().shipName, "");
  } finally {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else delete globalThis.localStorage;
  }
});

test("the opt-in sender skips hidden heartbeats and detaches on logout", async () => {
  const { scheduleDelivery } = await import("../src/api.ts");
  const timers = new Map(),
    win = new EventTarget(),
    doc = new EventTarget();
  win.setInterval = (fn, ms) => {
    timers.set(ms, fn);
    return ms;
  };
  win.clearInterval = (ms) => timers.delete(ms);
  const originals = new Map();
  for (const [name, value] of Object.entries({
    document: doc,
    window: win,
    navigator: { onLine: true },
  })) {
    originals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { value, configurable: true });
  }
  try {
    let beats = 0,
      batches = 0;
    const service = scheduleDelivery(
      { heartbeat: async () => beats++, flush: async () => ++batches },
      {},
      "test",
      () => true,
      assert.fail,
    );
    await service.flush();
    assert.equal(batches, 1);
    assert.equal(beats, 1);
    doc.hidden = true;
    timers.get(60000)();
    timers.get(10000)();
    assert.equal(beats, 1);
    assert.equal(batches, 1);
    doc.hidden = false;
    win.dispatchEvent(new Event("online"));
    await service.flush();
    assert.equal(beats, 2);
    assert.equal(batches, 2);
    service.stop();
    assert.equal(timers.size, 0);
    win.dispatchEvent(new Event("online"));
    assert.equal(beats, 2);
  } finally {
    for (const [name, old] of originals)
      if (old) Object.defineProperty(globalThis, name, old);
      else delete globalThis[name];
  }
});
