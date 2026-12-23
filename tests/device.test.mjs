import test from "node:test";
import assert from "node:assert/strict";
import { deviceLabels } from "../src/device.ts";
test("session reports contain coarse labels only, including tablets using desktop Safari", () => {
  for (const [agent, touches, device, os, browser] of [
    ["Macintosh Mac OS X Safari/604.1", 5, "Tablet", "iOS", "Safari"],
    ["iPhone CriOS/140 Mobile Safari/604.1", 5, "Phone", "iOS", "Chromium"],
    [
      "Android 12 Chrome/111 Mobile Safari/537.36",
      5,
      "Phone",
      "Android",
      "Chromium",
    ],
    [
      "Windows NT Chrome/141 Safari/537.36 Edg/141",
      0,
      "Desktop",
      "Windows",
      "Edge",
    ],
    ["unknown string", 0, "Other", "Other", "Other"],
  ])
    assert.deepEqual(deviceLabels(agent, touches), { device, os, browser });
});
