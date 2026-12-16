import 'package:puzzle_core/puzzle_core.dart';

import 'guess_resistance.dart';

/// Grades a verified [puzzle] under the eight grid symmetries. Normalizing
/// region order on every pass avoids rewarding a lucky solver scan order.
/// Returns a JSON-ready QA report. Mixed bands require editorial review.
Map<String, Object> selectionReport(PuzzleDefinition puzzle) {
  const grader = DifficultyGrader();
  final n = puzzle.size;
  final profiles = <SolvePacing>[];
  final bands = <Difficulty>{};
  final peaks = <int>[];
  for (var view = 0; view < 8; view++) {
    /// Mirror first, then rotate [cell] by the current number of quarter turns.
    Cell transform(Cell cell) {
      var row = cell.row;
      var col = view < 4 ? cell.col : n - 1 - cell.col;
      for (var turn = 0; turn < view % 4; turn++) {
        (row, col) = (col, n - 1 - row);
      }
      return Cell(row, col);
    }

    final labels = List.filled(n * n, -1);
    for (final region in puzzle.regions) {
      for (final original in region.cells) {
        final cell = transform(original);
        labels[cell.row * n + cell.col] = region.id;
      }
    }
    final groups = <int, Set<Cell>>{};
    for (final (i, label) in labels.indexed) {
      (groups[label] ??= <Cell>{}).add(Cell(i ~/ n, i % n));
    }
    final result = const StandardLogicSolver().solveState(
      size: n,
      regions: [
        for (final (id, cells) in groups.values.indexed)
          Region(id: id, cells: cells),
      ],
    );
    final expected = puzzle.solution.tokens.map(transform).toSet();
    if (!result.solved ||
        expected.length != n ||
        result.placedTokens.toSet().length != n ||
        !expected.containsAll(result.placedTokens)) {
      throw StateError('Invalid proof for ${puzzle.id} in orientation $view');
    }
    final grade = grader.grade(result, cellCount: n * n);
    bands.add(grade.band);
    peaks.add(grade.maxChainDepth);
    profiles.add(grader.pacing(result));
  }

  /// Summarize [metric] deterministically across the eight scan orders.
  double median(int Function(SolvePacing) metric) {
    final values = profiles.map(metric).toList()..sort();
    return (values[3] + values[4]) / 2;
  }

  peaks.sort();
  return {
    if (bands.length == 1 &&
        (bands.single == Difficulty.hard || bands.single == Difficulty.master))
      ...guessResistance(puzzle, bands.single),
    'size': n,
    'band': bands.length == 1 ? bands.single.name : 'review',
    'bands': bands.map((band) => band.name).toList()..sort(),
    'score': median((p) => p.score),
    'opening': median((p) => p.chains.first),
    'sustained': median((p) => p.sustained),
    'variety': median((p) => p.variety),
    'late': median((p) => p.late),
    'cascade': median((p) => p.cascade),
    'peakRange': [peaks.first, peaks.last],
  };
}
