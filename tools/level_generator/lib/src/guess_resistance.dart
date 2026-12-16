import 'dart:math';

import 'package:puzzle_core/puzzle_core.dart';

/// Measures a single blind attempt on a verified [puzzle]. Only [band]s
/// with no heart recovery use this screen. Keep the caps separate from
/// the logical grade so risky boards are rejected instead of downgraded.
Map<String, Object> guessResistance(PuzzleDefinition puzzle, Difficulty band) {
  final (hearts, floor, fiveLimit, winLimit) = switch (band) {
    Difficulty.hard => (3, 4, .30, .20),
    Difficulty.master => (2, 5, .08, .03),
    _ => throw ArgumentError('Expected Hard or Master'),
  };
  final sizes = puzzle.regions.map((r) => r.cells.length).toList()..sort();
  final small = sizes.where((size) => size == floor).length;
  final tokens = puzzle.solution.tokens;

  // Each bit denotes a confirmed find that would seal this square.
  final islands = [
    for (final region in puzzle.regions)
      [
        for (final cell in region.cells)
          tokens.indexed.fold<int>(0, (mask, entry) {
            final (i, token) = entry;
            return token.row == cell.row ||
                    token.col == cell.col ||
                    token.touches(cell) ||
                    region.cells.contains(token)
                ? mask | (1 << i)
                : mask;
          }),
      ],
  ];
  final cache = <(int, int), (double, double)>{};

  /// From [found] (one bit per token) and [lives], return probabilities of
  /// reaching five and finishing. [count] is the population of [found].
  /// After a miss the island is strictly smallest. The correct square's
  /// position in a random ordering is uniform, so collapse consecutive digs
  /// into one transition per affordable miss count. Losing paths add zero.
  (double, double) visit(int found, int count, int lives) {
    if (count == puzzle.size) return (count >= 5 ? 1.0 : 0.0, 1.0);
    final key = (found, lives);
    final prior = cache[key];
    if (prior != null) return prior;
    var fewest = puzzle.size * puzzle.size + 1;
    final tied = <int>[];
    for (final (i, region) in puzzle.regions.indexed) {
      final open = islands[i].where((mask) => mask & found == 0).length;
      if (open == 0 || open > fewest) continue;
      if (open < fewest) tied.clear();
      fewest = open;
      tied.add(tokens.indexWhere(region.cells.contains));
    }
    if (tied.isEmpty) throw StateError('Missing candidate in ${puzzle.id}');
    var five = 0.0;
    var win = 0.0;
    for (final i in tied) {
      for (var misses = 0; misses < min(lives, fewest); misses++) {
        final (nextFive, nextWin) =
            visit(found | (1 << i), count + 1, lives - misses);
        five += nextFive;
        win += nextWin;
      }
    }
    final divisor = tied.length * fewest;
    return cache[key] = (count >= 5 ? 1.0 : five / divisor, win / divisor);
  }

  // Discard floating-point noise from tie ordering across reflections.
  final (rawFive, rawWin) = visit(0, 0, hearts);
  final five = double.parse(rawFive.toStringAsFixed(12));
  final win = double.parse(rawWin.toStringAsFixed(12));
  return {
    'minIsland': sizes.first,
    'atFloor': small,
    'reachFive': five,
    'clear': win,
    'resistant': sizes.first >= floor &&
        small <= 3 &&
        five <= fiveLimit &&
        win <= winLimit,
  };
}
