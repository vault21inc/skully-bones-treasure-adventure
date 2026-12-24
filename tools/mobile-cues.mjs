// Run from the root with the existing Playwright Chromium. The app ships just
// the short rendered samples, so playback requires neither a browser nor a URL.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { chromium } from "playwright";
import { previews } from "../apps/mobile/preview.ts";
import { mapIds } from "../src/game.ts";

const rate = 24000;
function wave(samples) {
  const bytes = Buffer.alloc(44 + samples.length * 2);
  bytes.write("RIFF");
  bytes.writeUInt32LE(bytes.length - 8, 4);
  bytes.write("WAVEfmt ", 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(rate, 24);
  bytes.writeUInt32LE(rate * 2, 28);
  bytes.writeUInt16LE(2, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write("data", 36);
  bytes.writeUInt32LE(bytes.length - 44, 40);
  samples.forEach((s, i) =>
    bytes.writeInt16LE(Math.round(s * 32767), 44 + 2 * i),
  );
  return bytes;
}

const url = (code) =>
  "data:text/javascript;base64," + Buffer.from(code).toString("base64");
const source = (name) =>
  stripTypeScriptTypes(readFileSync("src/" + name + ".ts", "utf8"));
const scores = url(source("scores"));
const music = url(source("music").replace("./scores.ts", scores));
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
});
try {
  const page = await browser.newPage();
  const output = "apps/mobile/assets";
  mkdirSync(output, { recursive: true });
  for (const { id, number } of previews) {
    const level = mapIds.indexOf(id);
    for (const [cue, seconds] of Object.entries({
      mark: 0.14,
      miss: 1,
      found: 1.1,
      win: 2,
    })) {
      const samples = await page.evaluate(
        async ({ music, scores, level, cue, rate, seconds }) => {
          const { digSound, mapCue } = await import(music);
          const score = (await import(scores)).scores[level];
          let seed = 1 + level;
          Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
          const ctx = new OfflineAudioContext(1, rate * seconds, rate);
          if (cue === "mark") mapCue(ctx, score, "mark");
          else {
            digSound(ctx, cue === "miss", score);
            if (cue !== "miss") mapCue(ctx, score, "coin");
            if (cue === "win") mapCue(ctx, score, "clear");
          }
          return Array.from((await ctx.startRendering()).getChannelData(0));
        },
        { music, scores, level, cue, seconds, rate },
      );
      if (!samples.some((s) => Math.abs(s) > 0.01))
        throw new Error("Silent cue " + cue);
      writeFileSync(output + "/" + number + "-" + cue + ".wav", wave(samples));
    }
  }
} finally {
  await browser.close();
}
