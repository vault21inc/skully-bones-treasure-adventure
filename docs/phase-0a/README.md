# Phase 0A • Biscuit Beach opening puzzles

Three verified Easy fixtures are ready for browser playtesting. Each has one legal solution and eight forced placements using only Giveaway Cell and automatic marks. No guesses, hints, prefilled tokens or extra deduction rules are necessary.

## Teaching sequence

Each letter represents a connected region, with A through H corresponding to region IDs 0 through 7 on that board. Count rows from the top and columns from the left starting at 1. JSON coordinates are zero-based [row, column]. These fixtures supersede the illustrative grids in the concept art.

~~~text
01 • Row     02 • Column  03 • Touch
ABBBBCCC     AABBBCCC     AABCCCCC
ABBBBDCC     AAABBBCC     AABCCCCC
AABBBDDC     AAABDECC     ABBBBCCC
AAABBDCC     EEEEEEEC     ABBDDEEE
AAAEEEEC     FFFEGEEH     ADFDDEEE
AAFEEEEC     FFFEGHHH     ADDDGHEH
GGFFFHEC     FFFEGHHH     GGGGGHHH
GFFFFFFC     FFFGGHHH     GGGGGGHH
~~~

| Map | Seed | First dig | What the player can find next |
|---|---:|---|---|
| [01](levels/level_0001.json) · [Trace](traces/level_0001.json) | 663 | H at R7C6 | Row 7 rules out two cells of G. Only R8C1 remains in G. The solver takes an equally forced D at R3C7 first. |
| [02](levels/level_0002.json) · [Trace](traces/level_0002.json) | 7862 | D at R3C5 | Column 5 clears four cells of G, leaving R8C4. |
| [03](levels/level_0003.json) · [Trace](traces/level_0003.json) | 69 | F at R5C3 | Row 5 and column 3 still leave four options in D. Diagonal contact removes R4C4, R6C2 and R6C4, leaving R4C5. Longer shared diagonals remain legal. |

Use the trace for QA. Players may take any forced move in any order. Playtest whether three one-cell openings feel repetitive before selecting the full campaign.

## Why Easy failed

On an empty board every row and column has eight candidates. The original growth minimum gives every region at least three. No first Giveaway is possible, and any other deduction disqualifies Easy. A minimum of two has the same problem. A one-cell region is necessary for this grader, but cannot ensure uniqueness by itself.

[Baseline survey](survey.dart) with fresh GeneratorRng seeds 1 through 5,000 for each setting, maximum 15 cells, default retry limit. Both runs built all 5,000 layouts. The original uniqueness solver stops at two answers.

| Minimum | Boards with a one-cell region | Multiple solutions | Unique | Easy |
|---|---:|---:|---:|---:|
| 3 | 0 | 5,000 | 0 | 0 |
| 1 | 26 | 5,000 | 0 | 0 |

The minimum-three conflict is mathematical. The lack of unique boards is a sample result. Investigate ordinary growth yield separately before relying on it for harder bands.

## Tested alternative

[Experiment](experiment.py) chooses one of the 5,242 legal row and column arrangements that avoid touching, shuffles its tokens and grows connected regions from those seeds. Each additional cell must be ruled out by an earlier token’s row, column or immediate neighborhood. Thus the first region stays a single cell and each later region becomes forced in turn. This is an offline construction method. The solver never sees the planned order.

Of 30,000 seeds (0–29,999), 2,043 filled the board within the 15-cell cap. Of these, 317 had exactly one single-cell region and seven regions of 3–15 cells. All 317 were distinct after rotations, reflections and region relabeling. The [Dart check](check.dart) confirmed uniqueness, eight Giveaway placements, solution agreement and Easy grade for all 317. Only the three selected fixtures were exported.

**Adopted for the browser game.** Allow one single-cell region for Easy only, retaining the existing bounds elsewhere. This produced enough distinct candidates for the target of 200, subject to curation and playtesting. The Python implementation is the reference for the future TypeScript generator. The original Dart project and grading thresholds are unchanged.

## Verification and reproduction

[Independent tests](test_opening.py) check full connected coverage, region sizes, the long-diagonal example, and all 40,320 column permutations per fixture. They replay each step from an empty board, checking the forced cell and candidate counts before comparing the result to the sole answer. The selected JSON and traces also survived Dart deserialization and a second generation run byte for byte.

From this directory, run the independent tests with Python alone. The optional reproduction uses Python 3.15.2, Dart 3.11.5 and the resolved sibling TheGame workspace at revision 10fb98b05a9f548652ff4dd3202e61840a11deed. It writes into a temporary directory.

~~~sh
python3 -B -m unittest -v test_opening.py
source_dir="$PWD"
config="$PWD/../../../TheGame/.dart_tool/package_config.json"
work=$(mktemp -d)
mkdir "$work/levels" "$work/traces"
dart --packages="$config" survey.dart 3 5000
dart --packages="$config" survey.dart 1 5000
python3 experiment.py > "$work/candidates"
(cd "$work" && dart --enable-asserts --packages="$config" "$source_dir/check.dart" candidates)
diff -qr levels "$work/levels"
diff -qr traces "$work/traces"
~~~
