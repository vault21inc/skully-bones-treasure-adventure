# Phase 1I • Larger Master playtest

1. Expand Map 10 to ten connected islands on a 10×10 grid. Keep earlier maps, adjacent-only conflicts and one token per row, column and island.
2. Search offline. Independently count solutions and replay a full proof with the unchanged Dart solver. Reject stalled layouts.
3. Adapt controls, labels, hint diagrams, progress and saved attempts to board size.
4. Check the phone layout, full campaign and direct playtest route.

## Result

From 2,500 seeds, the offline search produced 2,100 unique-solution candidates. The unchanged Dart solver completed 1,827 of those by deduction. Seed 895 has ten connected islands, exactly one valid placement and a complete logic trace. The browser uses only the exported board during play.

| Board | Elimination steps before successive finds |
| --- | --- |
| Previous 8×8 | 12, 2, 6, 0, 0, 0, 0, 0 |
| New 10×10 | 10, 4, 6, 1, 0, 1, 0, 0, 0, 0 |

These counts describe one proof. The selection favored multiple chains by scoring each nonempty chain at three points plus its length capped at seven, then adding two points per higher-order step up to four. The score ranks candidates for this playtest only. The last four placements follow directly. Ask testers where they got stuck and whether smaller tap targets led to accidental digs.

## Reproduction

From this directory with the [local Dart workspace](../phase-1k.md) configured, use the same compiler and standard library for the seeded search.

```sh
packages=../../.dart_tool/package_config.json
clang++ -std=c++17 -O3 search.cpp -o /tmp/master-search
/tmp/master-search 2500 > /tmp/master-boards
dart --packages="$packages" ../phase-1f/verify.dart --scan /tmp/master-boards > /tmp/master-grades
dart --packages="$packages" ../phase-1f/verify.dart --phase-1i /tmp/master-boards
cd ../phase-1h
dart --packages="$packages" check.dart --phase-1i
```

Run `npm test` from the browser project for independent enumeration, connected regions, hints, scoring and save compatibility. The Chrome playthrough covers the jump link, tenth row and column, reload, campaign transition and ten chest checks.
