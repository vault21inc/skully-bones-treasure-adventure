import 'package:puzzle_core/puzzle_core.dart';
import 'package:test/test.dart';

/// Check the selection signals separately from the historical band contract.
void main() {
  test('repeated decisions outrank a single opening of equal total depth', () {
    final opening = SolvePacing([7, 0, 0, 0, 0, 0, 0, 0], 1);
    final spread = SolvePacing([1, 2, 1, 1, 0, 2, 0, 0], 1);
    expect(spread.sustained, 4);
    expect(spread.late, 1);
    expect(spread.cascade, 2);
    expect(spread.score, greaterThan(opening.score));
    expect(SolvePacing([12, 0, 0, 0, 0, 0, 0, 0], 1).score, opening.score);
    expect(SolvePacing(spread.chains, 3).score, greaterThan(spread.score));
  });

  test('a late deduction breaks the cascade and raises the score', () {
    final early = SolvePacing([1, 1, 0, 0, 0, 0, 0, 0], 1);
    final late = SolvePacing([1, 0, 0, 0, 0, 1, 0, 0], 1);
    expect(late.score, greaterThan(early.score));
    expect(SolvePacing(List.filled(8, 0), 0).score, 0);
    expect(SolvePacing(List.filled(12, 7), 4).score, 100);
  });

  test('incomplete proofs cannot earn a score', () {
    final stalled = SolveResult(solved: false, trace: [], placedTokens: []);
    expect(() => const DifficultyGrader().pacing(stalled), throwsArgumentError);
  });
}
