# Phase 1J • Grid comparison

1. Select a fresh 10×10 Hard board and generate a 12×12 Master. Preserve one token per row, column and connected island, adjacent-only conflicts and the five existing families.
2. Verify unique solutions and complete deduction traces with the existing Dart engine. Keep previous boards available for unfinished campaign attempts.
3. Update labels, chest, hints, shortcuts and layout. Test both sizes on phones and run the campaign.

## Playtest

Use `?playtest=09` and `?playtest=10`. Switch via the map number. Each link uses separate tab storage for this version. Compare time to first find, accidental taps, hints and solve time. Both size and difficulty change, so this measures the whole experience.

| Map | Grid | Grade | Seed | Elimination steps before successive placements |
| --- | --- | --- | --- | --- |
| 09 | 10×10 | Hard | 406 | 1, 6, 17, 5, 1, 0, 0, 0, 0, 0 |
| 10 | 12×12 | Master | 220 | 12, 3, 1, 11, 0, 0, 0, 1, 0, 0, 0, 0 |

Each row describes one verified solve path. The Master proof includes higher-order confinement, which remains outside Clack’s hint set.

## Reproduce from this directory

With the [local Dart workspace](../phase-1k.md) configured, run the last two lines to audit the shipped boards. The preceding commands regenerate the two boards and traces.

```sh
clang++ -std=c++17 -O3 ../phase-1i/search.cpp -o /tmp/hard
/tmp/hard 2500 > /tmp/comparison
clang++ -std=c++17 -O3 search.cpp -o /tmp/master
/tmp/master 500 >> /tmp/comparison
dart --packages=../../.dart_tool/package_config.json ../phase-1f/verify.dart --phase-1j /tmp/comparison
cd ../phase-1h
dart --packages=../../.dart_tool/package_config.json check.dart --current
```
