import assert from "node:assert/strict";
import test from "node:test";
import { metrics, standings } from "../src/standings.ts";

test("each comparison keeps join order on ties and shares the place", () => {
  for (const metric of Object.keys(metrics)) {
    const players = [2, 0, 4, 4, 2].map((n, avatar) => ({
      avatar,
      [metric]: n,
    }));
    const rows = standings(players, metric);
    assert.deepEqual(
      rows.map((m) => m.place),
      [1, 1, 3, 3, 5],
    );
    assert.deepEqual(
      rows.map((m) => m.avatar),
      [2, 3, 0, 4, 1],
    );
    assert.equal(players[0].avatar, 0);
    assert.equal(players[0].place, undefined);
  }
});
