import 'dart:io';

import 'package:level_generator/level_generator.dart';
import 'package:puzzle_core/puzzle_core.dart';

/// Compare the same seeds across growth settings without changing the engine.
/// Arguments give minimum size and trial count. Prints per-stage totals.
void main(List<String> args) {
  final min = int.parse(args[0]);
  final b = PuzzleCandidateBuilder(
    regionGenerator: RegionGrowthGenerator(minRegionSize: min),
  );
  final counts = <String, int>{};

  /// Record each passed filter separately so rejections can be localized.
  void hit(String k) => counts[k] = (counts[k] ?? 0) + 1;
  for (int i = 1; i <= int.parse(args[1]); i++) {
    late PuzzleDefinition p;
    try {
      p = b.buildCandidate(index: i, rng: GeneratorRng(i));
    } on RegionGenerationException {
      hit('failed');
      continue;
    }
    hit('built');
    final single = p.regions.any((r) => r.cells.length == 1);
    if (single) hit('singleton');
    final count = const PuzzleUniquenessFilter().evaluate(p).solutionCount;
    if (count != 1) {
      hit(count == 2 ? 'multiple' : 'none');
      continue;
    }
    hit('unique');
    if (single) hit('uniqueSingle');
    final s = const StandardLogicSolver().solve(p);
    if (!s.solved) {
      hit('stalled');
      continue;
    }
    final g = const DifficultyGrader().grade(s, cellCount: 64);
    hit(g.band.name);
    if (g.band == Difficulty.easy) stdout.writeln(i);
  }
  stdout.writeln('$min $counts');
}
