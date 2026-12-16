# Phase 1H • Sustained difficulty

1. Preserve the opening tutorial maps and existing 8×8 rules. Search connected layouts with the Phase 1F generator.
2. Require uniqueness and a complete deterministic solve using the existing Dart solver. Keep the original bands and Clack's four-family limit.
3. Compare the lengths and distribution of elimination chains between placements. Prefer several reasoning stages over a long opening followed by a cascade.
4. Replay the selected exports, independently enumerate solutions, test hints, protect saved progress, and run the browser campaign.

## Verified pack

The first four boards stay in place. Map 04 introduces elimination after optional practice. Maps 05–10 use the new layouts on first entry, restart or replay. An older saved attempt with moves, a paid clue or a result screen keeps its original layout. Earned scores, coins and unlocks carry forward.

The Phase 1F search across 30,000 seeds produced 27,007 candidates. The Dart uniqueness filter and standard logic solver accepted 24,324 seed results. These counts are before deduplicating symmetric layouts. The campaign still has ten maps. No new rules or solver families were introduced.

Each chain counts elimination steps before the next token in the saved proof. A single step can remove several squares. Zero means the solver can place a token immediately. These counts describe one deterministic solve, not a lower bound on human effort.

| Map | Band | Seed | Previous chains | New chains | Steps after first token, old → new |
| --- | --- | ---: | --- | --- | --- |
| 05 | Medium | 8420 | 4 2 0 0 0 0 0 0 | 1 1 2 1 0 1 0 0 | 2 → 5 |
| 06 | Medium | 18331 | 6 0 0 0 0 0 0 0 | 1 2 1 1 0 2 0 0 | 0 → 6 |
| 07 | Hard | 389 | 1 0 7 3 0 0 0 0 | 7 3 1 5 0 0 0 0 | 10 → 9 |
| 08 | Hard | 14280 | 9 0 1 0 0 0 0 0 | 10 1 5 3 0 0 0 0 | 1 → 9 |
| 09 | Hard | 18710 | 11 0 7 0 0 0 0 0 | 5 1 8 4 1 0 0 0 | 7 → 14 |
| 10 | Master | 8559 | 14 0 0 0 0 1 0 0 | 12 2 6 0 0 0 0 0 | 1 → 8 |

## Selection and limits

Within each band we favored several separate chains and blocking. A long opening alone was insufficient. Map 07 trades one later step for a harder opening and a fourth chain. Map 09 spreads its work across five placements. For Master we tested alternate scan orders by rotating and reflecting shortlisted candidates. Seed 8559 used four higher-order confinement steps in all eight orientations. The original finale used one in its saved trace. Clack still stops at the four player-facing families.

After the third token on Map 10, the last five follow directly. The next playtest should record where players pause, whether they can explain the first three placements and whether they used Clack. Difficulty remains a playtest judgment.

## Reproduce

Run from this directory with the [local Dart workspace](../phase-1k.md) configured. The first command audits the shipped files without writing them. The last command regenerates the six replacement layouts and proofs. Use the same compiler and standard library for seeded generation (Apple clang and libc++).

```sh
packages=../../.dart_tool/package_config.json
dart --packages="$packages" check.dart
clang++ -std=c++17 -O3 ../phase-1f/search.cpp -o /tmp/phase1h-search
/tmp/phase1h-search 30000 > /tmp/phase1h-candidates
dart --packages="$packages" ../phase-1f/verify.dart --scan /tmp/phase1h-candidates > /tmp/phase1h-grades
dart --packages="$packages" ../phase-1f/verify.dart --phase-1h /tmp/phase1h-candidates
```

The scan lists the seed, grade and family indices in solve order. Split the final field at each zero (a placement) to count the chains. From the browser project root, run `npm test` for independent solution enumeration, hint limits, difficulty checks and save compatibility. Run `npm run build` and `npm run test:browser` for the full voyage.
