# Phase 2 · Campaign generator audit

December 17, 2026 · Browser layout version 5 · Maps 01–25

**Reference replay passed.** Starting at the source searches, all 25 level JSON files, 25 deduction traces and the complete [selection report](phase-1k/resistance/report.jsonl) matched the shipped fixtures byte for byte. These are the comparison targets for the TypeScript generator port. The reference remains frozen at 25. The live campaign continues through Map 50.

| Band | Maps | Median pacing score range across maps | Median late decisions per map | Mean blind clear chance |
| --- | ---: | ---: | ---: | ---: |
| Easy | 3 | 0 | 0 | Unmeasured |
| Medium | 3 | 30–42 | 0–1 | Unmeasured |
| Hard | 11 | 44–57 | 1–2 | 12.10% |
| Master | 8 | 58–66 | 2 | 1.20% |

- The pack has twelve 8×8, nine 10×10 and four 12×12 boards. All have complete connected regions, exactly one solution and a full deduction proof from empty. All 200 orientation checks produced the transformed answer and retained the published band. No two layouts coincide after rotation, reflection or island relabeling.
- [Browser checks](../tests/advanced.test.mjs) independently enumerate answers and now compare the actual imported IDs, order, sizes, cells, answers and bands with the audited fixtures. The [blind play test](../tests/resistance.test.mjs) independently matches both reach-five and clear probabilities. All 19 Hard and Master boards meet the [selection limits](phase-1k/resistance/README.md). These odds model one attempt using a specific smallest-island strategy. They do not estimate human solve rates.
- The opening three maps tie at zero because they use only Giveaway Cell. Map 04 has zero median late decisions. For Maps 26–50 review the opening pattern and forced finish by hand alongside the score. A valid proof establishes that guessing is unnecessary. Difficulty and motivation still need playtests.

## Reference replay

Use the [local Dart workspace](phase-1k.md), Python 3, a C++17 compiler and Node 24+. Tested with Python 3.12.3, Dart 3.11.5 and Node 26.12.0. From the repository root run

```sh
dart analyze
dart test packages/puzzle_core tools/level_generator
(cd docs/phase-0a && python3 -B -m unittest -v test_opening.py)
python3 tools/replay_campaign.py
npm test
```

The [replay tool](../tools/replay_campaign.py) builds and exports into a temporary directory. It fails on any differing file or candidate. Use CXX to select the compiler. The three historical C++ searches accept an optional third argument for the inclusive first seed. The first two arguments remain the upper bound and minimum island size. For example, arguments `4269 4 4269` replay Map 07 in the 8×8 search. The tool compares single-seed replay with a range for each size.

| Maps | Search input | Export path |
| --- | --- | --- |
| 01–03 | Python growth, seeds 0–29,999, selected 663, 7862, 69 | Phase 0A |
| 04 | 8×8 seed 28, minimum 3 | Phase 1F |
| 05–06 | 8×8 seeds 8420 and 18331, minimum 3 | Phase 1H |
| 07–25 | [Selected seeds](phase-1k/resistance/selected.txt), minimum 4 for 07, 14 and 16, minimum 5 for the remaining 16 | Phase 1K resistance |

Historical exporters require full batches. Compare only their still-active entries. The older resistant manifest records seed, grid and answer but omits the search minimum. Replaying all three supported minimum settings identified exactly one matching setting per row. Future manifests should include engine revision, size, seed and generation parameters explicitly. A selected seed replay verifies reproducibility of these examples. It does not measure rejection rates or prove that the search will supply enough new candidates.

## TypeScript generator

**Passed on Maps 01–25.** The [offline generator](../tools/generator/pipeline.ts) takes only the [ordered seeds, sizes and minimums](../tools/generator/campaign.json) as generation inputs. It reproduced all 25 layouts, answers, difficulty records, published deduction traces and selection reports. Comparison uses parsed JSON so an integer and its decimal spelling compare equally. All 200 rotated and reflected boards solved to the transformed answers with stable bands. The 19 Hard and Master reports matched both blind probabilities at 12 decimal places. The [regression tests](../tests/generator.test.mjs) also check duplicate rejection, failed proofs, export safety and byte-identical repeat exports.

Use Node 24+ from the repository root. The browser bundle does not import the generator.

```sh
npm run generator -- verify
npm test
npm run build
```

- `verify` regenerates the frozen pack in memory. A rejected recipe or mismatched fixture fails the command. Keep this baseline at 25 even when the live campaign grows.
- `scan recipes.json` accepts a JSON array such as `[{"size":8,"seed":663,"minimum":1}]`. Use minimum 1 for 8×8 Easy growth or 3, 4 or 5 for boundary searches on 8×8, 10×10 or 12×12. Use unsigned 32-bit seeds. Counts go to stderr. JSON lines on stdout group survivors by band and size and rank by descending pacing, then lower blind clear probability and lower seed.
- `export recipes.json new-directory` assigns IDs from 1 in input order. Include the original 25 recipes first when extending the campaign so IDs and duplicate checks cover the full pack. Any rejection stops export before writing. A new directory receives a revisioned manifest, levels, traces and report. The CLI reads back and compares levels, traces and report. It refuses existing directories. Selection, quota decisions and publishing remain manual.

The search counts solutions separately from the proof. The proof uses only the five established deduction families and never reads the answer. A stalled orientation or a band change rejects the candidate. Hard and Master also require the [resistance and pacing limits](phase-1k/resistance/README.md). Structural errors and answer disagreements stop the run.

### Search sample

Each row ran seeds 1 through the indicated count. Each seed ran independently so this sample measures rejection before cross-seed deduplication. Search includes unfinished growth, size exclusions and boundary searches that ran out of attempts. Other columns count the first failed check. A pass can be in any band.

| Size | Minimum | Seeds | Search | Stalled | Band changed | Resistance | Pacing | Passed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 8×8 | 1 | 100 | 98 | 0 | 0 | 0 | 0 | 2 |
| 8×8 | 3 | 100 | 8 | 12 | 4 | 62 | 0 | 14 |
| 8×8 | 4 | 100 | 18 | 10 | 1 | 66 | 1 | 4 |
| 10×10 | 5 | 10 | 9 | 1 | 0 | 0 | 0 | 0 |
| 12×12 | 5 | 5 | 5 | 0 | 0 | 0 | 0 | 0 |

These small samples exercise failure paths. The larger boards need wider searches before estimating yield. No thresholds changed.

## The Misplaced Mail

Layout version 6 carries Captain-level play into the Buccaneer Isles. The afternoon postal harbor, five music cues, Museum shelf, mailbox repair and Express delivery pennant remain unchanged. Previously earned finds, coins and scores stay on the same map IDs. Started campaign attempts and results retain their [version 5 boards](phase-2/mail/v5) and heart rules until restart or replay. Untouched boards and direct playtest links use the new puzzles.

| Map | Band | Size | Median pacing | Elimination steps before each placement in the published proof | Blind clear |
| --- | --- | --- | --- | --- | --- |
| 26 | Hard | 10×10 | 50 | 5 0 1 0 0 1 1 1 0 0 | 16.45% |
| 27 | Hard | 10×10 | 54 | 3 1 1 0 0 1 1 1 0 0 | 16.42% |
| 28 | Master | 10×10 | 62 | 8 0 0 0 0 5 1 1 0 0 | 1.33% |
| 29 | Medium | 10×10 | 42 | 1 0 1 0 0 1 1 1 0 0 | — |
| 30 | Master | 12×12 | 57 | 4 0 7 0 0 0 0 1 1 1 0 0 | 1.58% |
| 31 | Hard | 10×10 | 48 | 1 1 2 1 0 1 1 1 0 0 | 13.00% |
| 32 | Master | 10×10 | 62 | 13 0 0 0 0 1 1 1 0 0 | 1.25% |
| 33 | Medium | 10×10 | 44 | 2 0 0 0 1 1 1 1 0 0 | — |
| 34 | Hard | 10×10 | 49 | 2 0 0 1 0 1 1 2 0 0 | 8.79% |
| 35 | Master | 10×10 | 65 | 9 1 0 0 0 1 1 1 0 0 | 1.95% |
| 36 | Hard | 10×10 | 53.5 | 3 3 0 0 0 1 1 1 0 0 | 10.18% |
| 37 | Master | 10×10 | 56 | 3 2 0 0 0 1 1 1 0 0 | 1.69% |
| 38 | Medium | 10×10 | 42 | 1 0 1 0 0 1 1 1 0 0 | — |
| 39 | Hard | 10×10 | 42 | 2 0 0 0 0 4 2 1 0 0 | 13.67% |
| 40 | Master | 10×10 | 59 | 4 1 0 0 0 3 1 1 0 0 | 2.64% |
| 41 | Hard | 10×10 | 57 | 8 0 0 0 0 1 1 1 0 0 | 10.52% |
| 42 | Hard | 10×10 | 48 | 1 1 0 3 3 1 1 1 0 0 | 9.56% |
| 43 | Medium | 10×10 | 39 | 1 0 0 0 0 1 2 1 0 0 | — |
| 44 | Hard | 10×10 | 50 | 2 6 0 0 0 2 1 1 0 0 | 12.65% |
| 45 | Master | 10×10 | 51 | 2 0 0 0 0 2 1 1 0 0 | 1.53% |
| 46 | Hard | 10×10 | 53 | 5 0 0 0 0 1 1 1 0 0 | 16.26% |
| 47 | Hard | 10×10 | 50 | 3 0 0 0 1 1 1 1 0 0 | 15.54% |
| 48 | Medium | 10×10 | 39 | 1 0 0 0 0 2 1 1 0 0 | — |
| 49 | Hard | 10×10 | 59.5 | 5 1 0 1 0 1 1 1 0 0 | 13.54% |
| 50 | Master | 10×10 | 55 | 2 0 1 0 0 3 1 1 0 0 | 2.10% |

Each board needs fresh eliminations with five, four and three tokens left in all eight orientations of the reference solve. The last two placements are forced. Other solve orders may differ. Map 28 has an eight-step opening and a five-step chain before placement six. Map 29 restores one heart per find and uses short deductions. Map 30 broadens the search to twelve islands and requires higher-order confinement twice in its published proof. Pacing scores summarize deduction timing and variety. Blind clear estimates one smallest-island attempt under the live heart rules. Test the perceived difficulty with players.

Maps 31–35 use 10×10 grids to keep cells readable on phones. Map 32 opens with 13 elimination steps followed by five placements in succession. Check whether the middle feels too quick. Map 33 gives players a heart refill per find. Map 34 requires two elimination steps with three tokens left. The harbor light warms with each map in Parcel Patrol. Each map has its own music and find. Map 35 installs the crane and completing the set unlocks the Winged seal.

Maps 36–40 keep the 10×10 grid. Compare the two chains of three eliminations that open Map 36 with the late chains of four and two on Map 39. Map 38 restores a heart per find. Map 40 requires three eliminations with five tokens remaining in every reference orientation. Check whether players still pause there after using automatic marks. Each step of golden hour brings a new music cue and a find for The Night Shift. Map 40 installs the mail beacon. Completing the set unlocks the Sunburst badge.

Maps 41–45 keep the 10×10 grid through sunset. Map 42 requires eliminations before seven of its ten placements. Map 45 uses higher-order confinement early. Check whether the quick middle on Maps 41 and 45 makes the fresh deductions with five tokens remaining more surprising. Each map has a new score and find for Last Call. Map 45 mounts the dusk bell and the full set unlocks the Twilight pennant.

Maps 46–50 move from sunset to moonlight. Map 47 requires fresh eliminations before placements five through eight. Map 48 restores one heart per find. Map 49 spreads six deduction breaks across ten placements. Map 50 uses all five deduction families. With five tokens left, two Confinement steps lead to a Touch-All elimination in the published proof. Fresh eliminations follow with four and three remaining. All eight reference orientations finish with the same 3–1–1–0–0 pattern. Completing Homeward Bound installs the compass and unlocks the North Star. The Mail Schooner is planned for Phase 3A.

The [manifest](phase-2/mail/manifest.json) records all 50 recipes in order. Run `npm test` to replay it, compare the [twenty-five mail proofs](phase-2/mail/traces) and [report](phase-2/mail/report.jsonl), check symmetry across the full pack and independently simulate guessing. The first 25 keep their original files. The browser test resumes a named ship from an older save, clears the twenty-five mail maps and equips all five rewards.
