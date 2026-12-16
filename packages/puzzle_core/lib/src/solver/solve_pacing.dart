import 'dart:math';

/// Per-proof measurements for offline selection within a difficulty band.
/// Each chain counts deduction applications before a token. Automatic
/// housekeeping and the number of cells removed by one step add no weight.
final class SolvePacing {
  /// Summarizes [chains] in placement order and [variety] distinct elimination
  /// families. Only the grader supplies these values from a completed proof.
  SolvePacing(List<int> chains, this.variety)
      : chains = List.unmodifiable(chains);

  final List<int> chains;
  final int variety;

  /// Counts reasoning stages after the first find to separate sustained
  /// pressure from an opening that immediately solves the rest of the board.
  int get sustained => chains.skip(1).where((depth) => depth > 0).length;

  /// Counts placements with fresh eliminations in the last third of the
  /// proof, rounded up to include four placements on a ten-cell side.
  int get late =>
      chains.skip(chains.length * 2 ~/ 3).where((d) => d > 0).length;

  /// Measures the uninterrupted run of free placements at the end.
  int get cascade => chains.reversed.takeWhile((d) => d == 0).length;

  /// Provisional 0–100 ranking for comparable boards. Limit the reward for
  /// one long opening and emphasize repeated decisions and a live endgame.
  int get score {
    final n = chains.length;
    final followUp = chains.skip(1).fold<int>(
          0,
          (total, depth) => total + min(depth, 7),
        );
    return (15 * min(chains.first, 7) / 7 +
            25 * sustained / (n - 1) +
            10 * followUp / (7 * (n - 1)) +
            20 * variety / 4 +
            20 * late / ((n + 2) ~/ 3) +
            10 * (1 - cascade / n))
        .round();
  }
}
