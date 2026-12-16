# Phase 1K • Guess resistance

The browser uses layout version 5 for fresh attempts. Maps 01–06 are unchanged. Maps 07–25 retain their sizes, order and bands. Active campaign saves keep their board until restart or replay. Playtest links start a separate session for this version. Digging, automatic exclusions, heart costs and rewards are unchanged.

## One attempt from an empty board

Choose uniformly among islands tied for fewest playable squares, then dig uniformly on that island. Repeat after each dig, using only the game's automatic exclusions and visible misses. No hints, notes, restarts, prior knowledge or logical deductions. Hard starts with three hearts and Master with two. Neither refills.

The [offline grader](../../../tools/level_generator/lib/src/guess_resistance.dart) enumerates probabilities. After a miss, that island has strictly fewer options than every other unsolved island. The player stays there until a hit or defeat. With k open cells, the correct dig is equally likely to appear in each of the k positions. Sum the branches that survive, each weighted by 1/k and the island tie probability. Cache by confirmed finds and remaining hearts. Report probabilities to 12 decimal places. The [independent browser rules test](../../../tests/resistance.test.mjs) plays individual digs on all 38 old and new boards.

## Selection limits

| Band | Minimum island | Maximum islands at minimum | Reach five | Clear |
| --- | ---: | ---: | ---: | ---: |
| Hard | 4 | 3 | ≤30% | ≤20% |
| Master | 5 | 3 | ≤8% | ≤3% |

These are provisional playtest limits. Rank passing boards first within each band and size, then prefer higher pacing, lower clear probability and lower seed. Reject failures on current export. Each replacement must have one solution, a complete logic proof, stable band across eight orientations, median late decisions ≥1, at least four placements requiring eliminations and an elimination with three tokens left in the published proof.

## Results

Equal weight per map. All 19 replacements reduced both probabilities. The mean pacing score went from 49.0 to 51.0 on Hard and 61.3 to 61.9 on Master. Individual scores vary. This experiment measures a specific guessing strategy. A player who remembers previous digs or uses some deductions can do better. Compare fresh attempts separately from retries in the next playtest.

| Band | Reach five before → after | Clear before → after |
| --- | ---: | ---: |
| Hard (11) | 63.12% → 17.38% | 45.28% → 12.10% |
| Master (8) | 30.80% → 3.65% | 9.61% → 1.20% |

[Previous audit](baseline.jsonl) and [current audit](report.jsonl) include all 25 maps. The [manifest](selected.txt) freezes the search output for Maps 07–25 in order.

| Map | Size | Band | Smallest island | Reach five before → after | Clear before → after | Pacing |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| 07 | 8 | Hard | 4 | 49.88% → 22.27% | 36.55% → 15.62% | 49 |
| 08 | 8 | Hard | 5 | 36.98% → 21.94% | 36.98% → 16.67% | 55 |
| 09 | 10 | Hard | 5 | 54.63% → 11.32% | 26.74% → 5.80% | 52 |
| 10 | 12 | Master | 5 | 11.11% → 1.81% | 2.00% → 0.53% | 63 |
| 11 | 8 | Hard | 5 | 83.33% → 13.61% | 66.67% → 13.61% | 44 |
| 12 | 8 | Hard | 5 | 83.33% → 15.64% | 66.67% → 15.64% | 49 |
| 13 | 8 | Hard | 5 | 58.33% → 14.31% | 43.06% → 13.06% | 49 |
| 14 | 8 | Hard | 4 | 66.67% → 8.85% | 58.33% → 8.85% | 50 |
| 15 | 10 | Hard | 5 | 75.00% → 17.11% | 50.52% → 6.44% | 49 |
| 16 | 10 | Hard | 4 | 36.11% → 24.88% | 32.41% → 11.63% | 50 |
| 17 | 10 | Hard | 5 | 75.00% → 22.78% | 50.52% → 18.19% | 57 |
| 18 | 10 | Hard | 5 | 75.00% → 18.49% | 29.69% → 7.55% | 57 |
| 19 | 10 | Master | 5 | 9.03% → 2.76% | 5.12% → 2.44% | 58 |
| 20 | 10 | Master | 5 | 27.78% → 5.28% | 9.98% → 1.70% | 62 |
| 21 | 10 | Master | 5 | 66.67% → 3.50% | 33.33% → 1.11% | 62 |
| 22 | 10 | Master | 5 | 50.00% → 3.12% | 16.67% → 0.99% | 62 |
| 23 | 12 | Master | 5 | 27.08% → 4.28% | 3.82% → 0.15% | 59 |
| 24 | 12 | Master | 6 | 24.54% → 2.17% | 3.09% → 0.52% | 63 |
| 25 | 12 | Master | 5 | 30.21% → 6.25% | 2.89% → 2.19% | 66 |

## Rebuild and verify

Run from the browser repo root with the [Dart workspace](../../phase-1k.md) ready.

```sh
(cd docs/phase-1k/resistance && dart ../export.dart --resistant)
(cd docs/phase-1h && dart check.dart --current --baseline --report > ../phase-1k/resistance/baseline.jsonl)
(cd docs/phase-1h && dart check.dart --current --report > ../phase-1k/resistance/report.jsonl)
npm test
npm run build
npm run test:browser
```

For new candidates use the 1F (8×8), 1I (10×10) or 1J (12×12) C++ search. The first argument is the seed limit. The second is the minimum island size, defaulting to three for historical reproduction. Use four or five for Hard and five for Master. Keep searches separate because seeds repeat across settings. For example, to rank a 10×10 sample, run

```sh
c++ -O3 -std=c++17 docs/phase-1i/search.cpp -o /tmp/skully-search
/tmp/skully-search 100 5 > /tmp/skully-candidates
dart docs/phase-1f/verify.dart --rank /tmp/skully-candidates
```

Choose the original candidate lines for the manifest, then run the export and checks above. Review Clack's opening hint in the published orientation. Reserve higher-order confinement for the Master grader.
