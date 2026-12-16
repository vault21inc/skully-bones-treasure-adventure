# Phase 1K puzzle verification and selection

The browser repository owns the offline Dart workspace. The initial copy came from TheGame revision `10fb98b05a9f548652ff4dd3202e61840a11deed`. Both packages, their tests and the dependency lockfile are here. No sibling checkout is needed. The browser continues to use static level data.

## Current campaign

The [guess resistance audit](phase-1k/resistance/README.md) covers the 19 replacements, limits and rebuild commands. Version 5 supersedes the Hard and Master layouts in the historical packs below.

## Run the checks

From the browser repository root with Dart 3.11.5 or a compatible SDK, run

```sh
dart pub get --enforce-lockfile
dart analyze
dart test packages/puzzle_core tools/level_generator
(cd docs/phase-1h && dart check.dart --current --report)
npm test
```

The audit checks Maps 01–25 against their stored grade and trace. Drop `--report` for the exact chains in the published orientation. Keep `--current` to include the 10×10 and 12×12 boards. The browser tests independently enumerate solutions.

Both [opening](phase-0a/check.dart) and [later](phase-1f/verify.dart) exports use [the same verifier](../tools/level_generator/lib/src/verify_puzzle.dart). A board must have connected islands covering the grid exactly once. The answer must contain one in-bounds token per row in row order, use every column exactly once and match the complete deduction proof. A separate search must find exactly one solution. These checks run with assertions off, before writing each board and again on replay.

## Ranking candidate maps

Use the existing [8×8](phase-1h/README.md), [10×10](phase-1i/README.md) or [12×12](phase-1j/README.md) search. Each line of candidate input contains a seed, row-major island labels and comma-separated token indices. Screen large runs with `--scan`, then feed the **original candidate lines** for the shortlist to the slower eight-orientation grader.

```sh
dart docs/phase-1f/verify.dart --rank /tmp/shortlist > /tmp/ranked.jsonl
```

This command only ranks. It skips stalled proofs, groups by band and size, and sorts eligible boards first, then by descending pacing score, lower blind clear probability and seed. Hard and Master candidates include the resistance screen. The existing phase export commands reproduce historical seed lists. The generic Dart pack CLI remains incomplete. The [encore exporter](phase-1k/export.dart) rebuilds the selected maps from the saved search output.

The [grader](../packages/puzzle_core/lib/src/solver/difficulty_grader.dart) keeps the existing five families and band thresholds. The [selection report](../tools/level_generator/lib/src/selection.dart) solves four rotations and their reflections, relabeling islands in reading order. Each solve must match the transformed answer. A band disagreement produces `review`. Set these boards aside until the discrepancy is understood.

The [pacing score](../packages/puzzle_core/lib/src/solver/solve_pacing.dart) measures repeated decisions within a band and grid size. A chain counts elimination steps before a placement. One step can eliminate many cells. Automatic exclusions cost nothing.

| Signal | Maximum points | Calculation |
| --- | ---: | --- |
| Opening | 15 | First chain depth divided by seven, capped at one |
| Sustained reasoning | 25 | Fraction of subsequent placements requiring eliminations |
| Follow-up depth | 10 | Mean subsequent chain length, capping each at seven, divided by seven |
| Variety | 20 | Five points per distinct elimination family |
| Endgame | 20 | Fraction of the last third requiring eliminations, rounding the number of placements up |
| Final cascade | 10 | One minus the fraction of placements in the uninterrupted easy finish |

Round each orientation's total to the nearest point, then take the median. Report the medians of each raw count separately and the full range of longest chains. Half steps reflect the middle two of eight observations. Weights are provisional. A zero for pure Giveaway boards means this score cannot distinguish them. Review those boards for teaching value.

### Original ten-map baseline

| Maps | Band | Score | Decisions after first find | Late decisions | Final cascade | Longest chain range |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 01–03 | Easy | 0 | 0 | 0 | 8 | 0 |
| 04 | Medium | 30 | 2 | 0 | 3 | 3 |
| 05–06 | Medium | 42 | 4 | 1 | 2 | 2 |
| 07 | Hard | 47 | 3 | 0 | 4 | 6–9 |
| 08 | Hard | 47 | 3 | 0 | 4 | 8–10 |
| 09 | Hard | 30 | 2.5 | 0 | 6.5 | 11–19 |
| 10 | Master | 51.5 | 4 | 0 | 4.5 | 12–14 |

## Encore voyage

In version 4, Maps 01–10 retained their original IDs, layouts and progress. The encore returns to Crooked Cove for eight Hard maps, then Dead Man’s Lagoon for seven Master maps. The [version 4 selection report](phase-1k/report.jsonl) covers all 25 boards. The Node tests independently check uniqueness and reject duplicates under rotation, reflection or island relabeling.

| Maps | Band | Grid | Seeds in play order | Pacing scores |
| --- | --- | --- | --- | --- |
| 11–14 | Hard | 8×8 | 877, 54, 2168, 1648 | 46, 46.5, 53, 54 |
| 15–18 | Hard | 10×10 | 2573, 1948, 1342, 1699 | 49, 50, 57, 59 |
| 19–22 | Master | 10×10 | 6, 988, 950, 597 | 60, 60.5, 62, 65 |
| 23–25 | Master | 12×12 | 371, 579, 272 | 63, 63, 65 |

Every new board keeps its band in all eight orientations and has a median of at least one fresh decision in the final third. In the published proof, at least four separate placements require elimination chains, including the third-to-last find. Only the last two placements follow directly at the end. Human paths can differ.

The [manifest](phase-1k/selected.txt) freezes the selected candidate lines from the 1F, 1I and 1J searches in play order. From the project root, rebuild the original 15 levels and traces, then refresh the baseline audit with

```sh
(cd docs/phase-1k && dart export.dart)
(cd docs/phase-1h && dart check.dart --current --baseline --report > ../phase-1k/resistance/baseline.jsonl)
```

## Playtest calibration

With consent, record one anonymous attempt per JSON line in a local file outside the repository. Use the current layout and separate files for different device classes or display modes. The following example is synthetic.

```json
{"id":"level_0009","experience":"experienced","completed":true,"seconds":132,"firstSeconds":12,"stalls":1,"hints":1,"mistakes":2,"misTaps":1}
```

Use `beginner` or `experienced`. Record whole active seconds until completion or stopping, seconds to first find (null if none), pauses of at least 30 seconds while solving, hints requested, total wrong digs and how many were accidental. Exclude breaks. Keep the same stall definition across testers.

```sh
(cd docs/phase-1h && dart check.dart --current --report --observations=/tmp/attempts.jsonl)
```

Compare the predictions with each group's completion counts and median times, stalls, hints, reasoning mistakes and accidental taps. Completion times use finished solves only. First-find times use attempts with a find. The other medians include stopped attempts. No observations means no calibration evidence. The game collects nothing automatically.

Before Phase 2, check whether slower openings match higher opening counts and whether sustained boards cause more stalls or hints on comparable devices. Investigate high accidental-tap rates separately. Record disagreements and retest any weight changes against fresh boards before changing campaign order.
