"""Reproduce the Easy growth experiment. Write candidates to stdout for check.dart."""
import itertools
import random
import sys
from collections import Counter

cells = set(range(64))
neighbors = [
    {j for j in cells if abs(i // 8 - j // 8) + abs(i % 8 - j % 8) == 1} for i in cells
]
blocked = [
    {
        j
        for j in cells
        if i // 8 == j // 8
        or i % 8 == j % 8
        or (abs(i // 8 - j // 8) <= 1 and abs(i % 8 - j % 8) <= 1)
    }
    for i in cells
]
placements = [
    p
    for p in itertools.permutations(range(8))
    if all(abs(a - b) > 1 for a, b in zip(p, p[1:]))
]


def grow(seed):
    """Build connected regions whose extra cells are blocked by earlier tokens."""
    rng = random.Random(seed)
    tokens = [8 * i + j for i, j in enumerate(rng.choice(placements))]
    rng.shuffle(tokens)
    remaining = cells - set(tokens)
    allowed = []
    earlier = set()
    for token in tokens:
        allowed.append(earlier)
        earlier = earlier | blocked[token]
    fronts = [neighbors[t] & allowed[i] & remaining for i, t in enumerate(tokens)]
    regions = [{t} for t in tokens]
    while remaining:
        options = [i for i, f in enumerate(fronts) if f and len(regions[i]) < 15]
        if not options:
            return None
        i = min(options, key=lambda i: len(regions[i]) + rng.random() * 4)
        x = rng.choice(sorted(fronts[i]))
        remaining.remove(x)
        regions[i].add(x)
        for frontier in fronts:
            frontier.discard(x)
        fronts[i].update(neighbors[x] & remaining & allowed[i])
    return regions, tokens


def canonical(grid):
    """Ignore region numbering, rotation and reflection when comparing layouts."""
    keys = []
    for _ in range(4):
        for rows in (grid, grid[::-1]):
            order = {}
            keys.append(
                tuple(order.setdefault(x, len(order)) for row in rows for x in row)
            )
        grid = list(zip(*grid[::-1]))
    return min(keys)


if __name__ == "__main__":
    totals = Counter()
    seen = set()
    for seed in range(30000):
        result = grow(seed)
        if not result:
            continue
        totals["complete"] += 1
        regions, tokens = result
        if min(map(len, regions[1:])) < 3:
            continue
        totals["eligible"] += 1
        labels = "".join(
            str(next(i for i, g in enumerate(regions) if x in g)) for x in range(64)
        )
        key = canonical([labels[i : i + 8] for i in range(0, 64, 8)])
        if key in seen:
            continue
        seen.add(key)
        print(seed, labels, ",".join(map(str, sorted(tokens))))
    print(dict(totals), len(seen), "distinct", file=sys.stderr)
