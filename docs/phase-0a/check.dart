import 'dart:io';

import 'package:level_generator/level_generator.dart';
import 'package:puzzle_core/puzzle_core.dart';

/// Validate candidates against the local Dart engine. Each input line supplies a seed, row-major region labels and sorted token
/// indices. Only the three selected levels are exported, with separate traces.
void main(List<String> args) {
  const selected = [663, 7862, 69];
  var passed = 0;
  final remaining = selected.toSet();
  for (final line in File(args.single).readAsLinesSync()) {
    final parts = line.trim().split(RegExp(r'\s+'));
    if (parts.length != 3) {
      throw const FormatException('Expected seed, grid and answer');
    }
    final seed = int.parse(parts[0]);
    final grid = parts[1];
    final n = selected.indexOf(seed) + 1;
    final id = 'level_000$n';
    final p = decodeCandidate(id, grid, parts[2], 8);
    final result = verifyPuzzle(p);
    final grade = const DifficultyGrader().grade(result, cellCount: 64);
    if (!result.solved ||
        grade.band != Difficulty.easy ||
        result.trace.length != 8 ||
        result.trace.any(
          (e) => e.family != DeductionFamily.giveawayCell || !e.isPlacement,
        )) {
      throw StateError('Logic $seed');
    }
    passed++;
    if (n == 0) continue;
    if (!remaining.remove(seed)) throw StateError('Repeated seed $seed');
    exportPuzzle(p, result);
    stdout.writeln('$id $seed $grade');
  }
  if (remaining.isNotEmpty) throw StateError('Missing seeds $remaining');
  stdout.writeln('Verified $passed');
}
