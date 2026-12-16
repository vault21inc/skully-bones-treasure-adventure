import 'dart:io';

import 'package:level_generator/level_generator.dart';
import 'package:puzzle_core/puzzle_core.dart';

/// Run from resistance/ with --resistant for the current Hard and Master
/// pack. With no arguments rebuild the historical encore in phase-1k/.
/// Require stable bands and a deduction with three tokens still to find.
void main(List<String> args) {
  final current = args.isNotEmpty && args.single == '--resistant';
  if (args.isNotEmpty && !current) throw ArgumentError('Expected --resistant');
  final first = current ? 7 : 11;
  final lines = File('selected.txt').readAsLinesSync();
  if (lines.length != 26 - first) throw StateError('Wrong map count');
  for (final (i, line) in lines.indexed) {
    final [seed, grid, indices] = line.split(' ');
    final number = i + first;
    final size = number == 10 || number >= 23
        ? 12
        : number == 9 || number >= 15
            ? 10
            : 8;
    final puzzle = decodeCandidate(
      'level_${number.toString().padLeft(4, "0")}',
      grid,
      indices,
      size,
    );
    final proof = verifyPuzzle(puzzle);
    final chains = const DifficultyGrader().pacing(proof).chains;
    final report = selectionReport(puzzle);
    if (report['band'] != (number == 10 || number >= 19 ? 'master' : 'hard') ||
        (current && report['resistant'] != true) ||
        (report['late'] as double) < 1 ||
        chains.where((depth) => depth > 0).length < 4 ||
        chains[chains.length - 3] == 0) {
      throw StateError('Selection failed on $number, seed $seed');
    }
    exportPuzzle(puzzle, proof);
    stdout.writeln('$number $seed ${report["score"]} $chains');
  }
}
