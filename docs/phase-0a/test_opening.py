"""Independent regression tests for the three published Phase 0A fixtures."""
import itertools
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parent
AXIS = range(8)
BOARD = set(itertools.product(AXIS, repeat=2))


def separated(cols):
    """Permutations already enforce rows and columns. Only neighboring rows can touch."""
    return all(abs(cols[i] - cols[i - 1]) > 1 for i in range(1, 8))


class OpeningTests(unittest.TestCase):
    def test_diagonal(self):
        self.assertTrue(separated([0, 2, 4, 6, 1, 3, 5, 7]))
        self.assertFalse(separated([0, 1, 4, 6, 2, 5, 3, 7]))

    def test_levels(self):
        for n, opening in enumerate([(6, 5), (2, 4), (4, 2)], 1):
            with self.subTest(n=n):
                name = f"level_{n:04d}"
                level = json.loads((ROOT / "levels" / f"{name}.json").read_text())
                trace = json.loads((ROOT / "traces" / f"{name}.json").read_text())
                self.assertEqual(
                    (level["id"], level["size"], level["version"]), (name, 8, 1)
                )
                self.assertEqual(
                    level["difficulty"],
                    dict(
                        band="easy",
                        families=["giveawayCell"],
                        steps=8,
                        maxChainDepth=0,
                        firstPlacementDepth=0,
                        minCandidateDensity=0,
                    ),
                )
                regions = {}
                owner = {}
                for region in level["regions"]:
                    cells = set(map(tuple, region["cells"]))
                    self.assertEqual(len(cells), len(region["cells"]))
                    self.assertTrue(
                        cells and cells <= BOARD and cells.isdisjoint(owner)
                    )
                    self.assertNotIn(region["id"], regions)
                    regions[region["id"]] = cells
                    owner.update(dict.fromkeys(cells, region["id"]))
                    reached = {min(cells)}
                    while True:
                        adjacent = {
                            (r + dr, c + dc)
                            for r, c in reached
                            for dr, dc in ((0, 1), (0, -1), (1, 0), (-1, 0))
                        }
                        new = (cells & adjacent) - reached
                        if not new:
                            break
                        reached.update(new)
                    self.assertEqual(reached, cells)
                self.assertEqual(set(owner), BOARD)
                self.assertEqual(set(regions), set(AXIS))
                self.assertEqual(regions[owner[opening]], {opening})
                self.assertTrue(
                    all(3 <= len(g) <= 15 for g in regions.values() if opening not in g)
                )
                # Exhaustive oracle uses no engine code, generator or saved answer.
                answers = [
                    list(enumerate(cols))
                    for cols in itertools.permutations(AXIS)
                    if separated(cols)
                    and len({owner[r, c] for r, c in enumerate(cols)}) == 8
                ]
                self.assertEqual(len(answers), 1)
                self.assertEqual(answers[0], list(map(tuple, level["solution"])))
                # Replay from a blank board without consulting the solution.
                available = BOARD.copy()
                placements = set()
                self.assertEqual(len(trace), 8)
                for step in trace:
                    r, c = step["placed"]
                    self.assertIn((r, c), available)
                    self.assertEqual(
                        (step["family"], step["eliminated"], step["chainDepth"]),
                        ("giveawayCell", [], 0),
                    )
                    self.assertEqual(step["candidatesBefore"], len(available))
                    groups = [
                        {(r, j) for j in AXIS},
                        {(i, c) for i in AXIS},
                        regions[owner[r, c]],
                    ]
                    self.assertTrue(
                        any(group & available == {(r, c)} for group in groups)
                    )
                    placements.add((r, c))
                    available.difference_update(*groups)
                    available -= {
                        (i, j) for i, j in BOARD if max(abs(i - r), abs(j - c)) < 2
                    }
                    self.assertEqual(step["candidatesAfter"], len(available))
                self.assertFalse(available)
                self.assertEqual(placements, set(answers[0]))
