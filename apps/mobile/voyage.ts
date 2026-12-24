import {
  consult,
  finished,
  fresh,
  layoutVersion,
  mapIds,
  play,
  puzzleFor,
  record,
  state,
  undo,
  type Run,
} from "../../src/game.ts";
import { junkNames } from "../../src/core/junk.ts";
import { previews } from "./preview.ts";

type Attempt = { run: Run; best: number; gain: number };
export type Voyage = {
  active: string;
  attempts: Record<string, Attempt>;
  sound: boolean;
  haptics: boolean;
};

export function newVoyage(): Voyage {
  const attempts: Voyage["attempts"] = {};
  for (const { id } of previews) {
    attempts[id] = { run: fresh(mapIds.indexOf(id)), best: 0, gain: 0 };
  }
  return { active: previews[0].id, attempts, sound: true, haptics: true };
}

export type Move =
  | { type: "mark" | "erase"; cells: number[] }
  | { type: "dig"; cell: number }
  | { type: "hint" | "undo" | "restart" };

export type Cue = "mark" | "found" | "miss" | "win" | "hint";

// One input sample can cross several cells. Save and render it once, while
// leaving an individual undo entry for each changed square in the shared run.
export function advance(
  voyage: Voyage,
  move: Move,
): { voyage: Voyage; cue?: Cue } {
  const { active, attempts } = voyage;
  const current = attempts[active];
  const prior = current.run;
  if (move.type !== "restart" && finished(prior)) return { voyage };
  const run: Run =
    move.type === "restart"
      ? fresh(prior.level)
      : {
          ...prior,
          marks: [...prior.marks],
          undo: [...prior.undo],
          tokens: [...prior.tokens],
          misses: [...prior.misses],
          junkByCell: { ...prior.junkByCell },
          clue: prior.clue && { ...prior.clue },
        };
  let { best } = current;
  let gain = 0;
  let cue: Cue | undefined;
  const valid = (cell: number) =>
    Number.isInteger(cell) && cell >= 0 && cell < puzzleFor(run).regions.length;
  switch (move.type) {
    case "mark":
    case "erase": {
      const from = move.type === "mark" ? "empty" : "mark";
      for (const cell of move.cells) {
        if (valid(cell) && state(run, cell) === from) {
          play(run, cell, false);
          cue = "mark";
        }
      }
      if (!cue) return { voyage };
      break;
    }
    case "dig": {
      if (!valid(move.cell)) return { voyage };
      const result = play(run, move.cell, true);
      if (result !== "found" && result !== "miss") return { voyage };
      cue = result;
      if (result === "found" && finished(run)) {
        const scores: number[] = [];
        scores[run.level] = best;
        gain = record(run, scores);
        best = scores[run.level];
        cue = "win";
      }
      break;
    }
    case "undo":
      if (!run.undo.length) return { voyage };
      undo(run);
      cue = "mark";
      break;
    case "hint":
      if (consult(run)) cue = "hint";
      else if (!run.clue) return { voyage };
      break;
  }
  return {
    voyage: {
      ...voyage,
      attempts: { ...attempts, [active]: { run, best, gain } },
    },
    cue,
  };
}

// Reject damaged or incompatible snapshots before feeding them to the board.
// The caller keeps the original save untouched if this throws.
export function restore(raw: string | null): Voyage {
  if (raw === null) return newVoyage();
  const saved: Voyage = JSON.parse(raw);
  const within = (n: number, max: number) =>
    Number.isInteger(n) && n >= 0 && n <= max;
  if (
    !previews.some((map) => map.id === saved.active) ||
    typeof saved.sound !== "boolean" ||
    typeof saved.haptics !== "boolean"
  )
    throw new Error("Invalid mobile preferences");
  for (const { id, size, hearts } of previews) {
    const { run, best, gain } = saved.attempts[id];
    const cells = (list: number[]) =>
      Array.isArray(list) && list.every((i) => within(i, size * size - 1));
    const { clue, marks, misses, tokens } = run;
    if (
      mapIds[run.level] !== id ||
      run.layoutVersion !== layoutVersion ||
      !within(run.lives, hearts) ||
      !within(best, 3) ||
      !within(gain, 100) ||
      !cells(marks) ||
      !cells(misses) ||
      !cells(tokens) ||
      !cells(run.undo) ||
      new Set([...marks, ...misses, ...tokens]).size !==
        marks.length + misses.length + tokens.length ||
      !run.junkByCell ||
      misses.some((i) => !within(run.junkByCell[i], junkNames.length - 1)) ||
      run.mistakes !== misses.length ||
      typeof run.assisted !== "boolean" ||
      (clue !== undefined &&
        (!run.assisted ||
          typeof clue.group !== "string" ||
          !cells(clue.squares) ||
          ((clue.family || clue.evidence !== undefined) &&
            !cells(clue.evidence!))))
    )
      throw new Error("Invalid mobile attempt " + id);
  }
  return saved;
}
