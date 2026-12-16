# Biscuit Beach • Maps 04–10

All seven maps have eight orthogonally connected islands of 3–15 squares. Each has one solution and a complete logic trace. The depth columns count consecutive deductions before placing a token, first at the opening and then anywhere on the board.

| Map | Grade | Seed | Opening | Longest |
| --- | --- | ---: | ---: | ---: |
| 04 | Medium | 28 | 3 | 3 |
| 05 | Medium | 37 | 4 | 4 |
| 06 | Medium | 2584 | 6 | 6 |
| 07 | Hard | 46 | 1 | 7 |
| 08 | Hard | 65 | 9 | 9 |
| 09 | Hard | 383 | 11 | 11 |
| 10 | Master | 163 | 14 | 14 |

Map 07 starts gently before introducing blocking. Map 10 requires higher-order confinement. Clack stops at the limit of the four player-facing rules. Solver grades still need human playtesting.

## Reproduce the pack

Run from this folder with the [local Dart workspace](../phase-1k.md) configured. The offline search enumerates row and column placements, rejects adjacent diagonals and moves island boundaries while preserving connectivity. From 4,000 seeds it found 3,601 unique-solution candidates. The original Dart solver finished 3,239 by logic. The verifier exports the seven chosen seeds and replays the saved files. It rejects changes to their bands, solutions or replay traces within the run.

```sh
clang++ -std=c++17 -O3 search.cpp -o /tmp/biscuit-search
/tmp/biscuit-search > /tmp/biscuit-candidates
dart --packages=../../.dart_tool/package_config.json verify.dart /tmp/biscuit-candidates
```

From the browser project root, run `npm test` for independent solution enumeration and hint checks. Run `npm run build` followed by `npm run test:browser` for campaign progression, artwork alignment and save migration. The browser ships only the level data. It never runs the generator or reads solver traces for hints.
