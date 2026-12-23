import assert from "node:assert/strict";
import { build } from "vite";
import { chromium } from "playwright";

// Exercise scoped queues inside a disposable browser origin without a network listener.
const output = await build({
  logLevel: "silent",
  build: {
    write: false,
    lib: { entry: "src/activity.ts", name: "activity", formats: ["iife"] },
  },
});
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
});
try {
  const page = await browser.newPage();
  await page.route("**/*", (r) =>
    r.fulfill({ contentType: "text/html", body: "<body></body>" }),
  );
  await page.goto("https://game.example.invalid/");
  await page.addScriptTag({ content: [output].flat()[0].output[0].code });
  const result = await page.evaluate(async () => {
    const owners = [crypto.randomUUID(), crypto.randomUUID()];
    const stores = await Promise.all(
      owners.map((owner) => activity.openActivity(owner)),
    );
    const ids = [];
    for (const [i, db] of stores.entries()) {
      const move = {
        id: crypto.randomUUID(),
        session: crypto.randomUUID(),
        at: new Date().toISOString(),
        scope: "campaign",
        action: "start",
        activeMs: 0,
        board: {
          level: 0,
          layoutVersion: 6,
          lives: 3,
          mistakes: 0,
          assisted: false,
          marks: [],
          tokens: [],
          misses: [],
          junkByCell: {},
          undo: [],
        },
      };
      ids.push(await activity.append(db, move, undefined, owners[i]));
    }
    const seen = [];
    for (const db of stores) {
      await activity.deliverBatch(db, async (frames) => {
        seen.push(frames.map((f) => [f.id, f.guest]));
        return frames.map((f) => f.id);
      });
      db.close();
    }
    return { seen, expected: owners.map((owner, i) => [[ids[i], owner]]) };
  });
  assert.deepEqual(result.seen, result.expected);
  console.log("IndexedDB profile separation passed");
} finally {
  await browser.close();
}
