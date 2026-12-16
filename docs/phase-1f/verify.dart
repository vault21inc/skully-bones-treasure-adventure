import 'dart:convert';
import 'dart:io';
import 'dart:math';

import 'package:level_generator/level_generator.dart';
import 'package:puzzle_core/puzzle_core.dart';

/// Validate candidates against the local Dart engine. Each input line supplies a seed, row-major region labels and sorted token
/// indices. By default export Phase 1F. Pass --phase-1h from the Phase 1H
/// directory for the replacement pack, --phase-1i from Phase 1I for the
/// 10×10 finale, or --phase-1j for the mixed-size comparison. Use --scan
/// for legacy grades or --rank for orientation-independent JSON lines. Mixed-size inputs can reuse seeds across sizes.
void main(List<String> args) {
  if (args.isEmpty ||
      args.length > 2 ||
      (args.length == 2 &&
          !const {
            '--rank',
            '--scan',
            '--phase-1h',
            '--phase-1i',
            '--phase-1j',
          }.contains(args.first))) {
    throw ArgumentError('Expected an optional mode and one candidate file');
  }
  final comparison = args.first == '--phase-1j';
  final selected = switch (args.first) {
    '--phase-1j' => <int>[406, 220],
    '--phase-1i' => <int>[895],
    '--phase-1h' => <int>[8420, 18331, 389, 14280, 18710, 8559],
    '--scan' || '--rank' => <int>[],
    _ => <int>[28, 37, 2584, 46, 65, 383, 163],
  };
  final ranked = <Map<String, Object>>[];
  var passed = 0;
  final remaining = selected.toSet();
  for (final line in File(args.last).readAsLinesSync()) {
    final parts = line.trim().split(RegExp(r'\s+'));
    if (parts.length != 3) {
      throw const FormatException('Expected seed, grid and answer');
    }
    final seed = int.parse(parts[0]);
    if (selected.isNotEmpty && !selected.contains(seed)) continue;
    final grid = parts[1];
    final size = sqrt(grid.length).toInt();
    final n = selected.indexOf(seed) + 11 - selected.length;
    if (size * size != grid.length) throw StateError('Non-square grid');
    if (comparison && size != (n == 9 ? 10 : 12)) continue;
    if (!comparison &&
        selected.isNotEmpty &&
        size != (args.first == '--phase-1i' ? 10 : 8)) {
      throw StateError('Unexpected grid size');
    }
    final id = selected.isEmpty
        ? 'seed_$seed'
        : 'level_${n.toString().padLeft(4, "0")}';
    final p = decodeCandidate(id, grid, parts[2], size);
    final result = verifyPuzzle(p, allowStall: selected.isEmpty);
    if (!result.solved) continue;
    final grade = const DifficultyGrader().grade(
      result,
      cellCount: grid.length,
    );
    passed++;
    if (args.first == '--rank') {
      ranked.add({'seed': seed, ...selectionReport(p)});
      continue;
    }
    if (selected.isEmpty) {
      stdout.writeln(
        '$seed ${jsonEncode(grade)} ${result.trace.map((e) => e.family.index).join()}',
      );
      continue;
    }
    if (grade.band !=
        (n <= 6
            ? Difficulty.medium
            : n <= 9
                ? Difficulty.hard
                : Difficulty.master)) {
      throw StateError('Unexpected grade $seed');
    }
    if (!remaining.remove(seed)) throw StateError('Repeated seed $seed');
    exportPuzzle(p, result);
    stdout.writeln('$id $seed $grade');
  }
  if (remaining.isNotEmpty) throw StateError('Missing seeds $remaining');
  if (args.first != '--rank') {
    stdout.writeln('Verified $passed');
    return;
  }
  final bands = [...Difficulty.values.map((band) => band.name), 'review'];
  ranked.sort((a, b) {
    final byBand = bands
        .indexOf(a['band'] as String)
        .compareTo(bands.indexOf(b['band'] as String));
    if (byBand != 0) return byBand;
    final bySize = (a['size'] as int).compareTo(b['size'] as int);
    if (bySize != 0) return bySize;
    if (a['resistant'] != b['resistant']) {
      return a['resistant'] == true ? -1 : 1;
    }
    final byScore = (b['score'] as double).compareTo(a['score'] as double);
    if (byScore != 0) return byScore;
    if (a.containsKey('clear')) {
      final byRisk = (a['clear'] as double).compareTo(b['clear'] as double);
      if (byRisk != 0) return byRisk;
    }
    return (a['seed'] as int).compareTo(b['seed'] as int);
  });
  for (final row in ranked) {
    stdout.writeln(jsonEncode(row));
  }
}
