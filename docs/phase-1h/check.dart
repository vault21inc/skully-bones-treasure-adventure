import 'dart:convert';
import 'dart:io';

import 'package:level_generator/level_generator.dart';
import 'package:puzzle_core/puzzle_core.dart';

/// Audit the shipped voyage from this directory without regenerating assets.
/// Use --current for the latest boards, add --baseline for the earlier
/// 25 maps or use --phase-1i for the old finale. Reject any non-unique board, stalled proof, incorrect
/// answer, stale grade or trace. Prints elimination counts before each token
/// to expose difficulty concentrated at the start of a solve. With --report,
/// emit JSON lines, optionally joined to --observations=FILE for current maps.
void main(List<String> args) {
  final report = args.contains('--report');
  final observations = args.where((arg) => arg.startsWith('--observations='));
  if (observations.isNotEmpty && (!report || !args.contains('--current'))) {
    throw ArgumentError('Observations require --current --report');
  }
  final rows = <String, Map<String, Object>>{};
  for (var n = 1; n <= (args.contains('--current') ? 25 : 10); n++) {
    final screened =
        n >= 7 && args.contains('--current') && !args.contains('--baseline');
    final pack = screened
        ? '../phase-1k/resistance'
        : n > 10
            ? '../phase-1k'
            : n < 4
                ? '../phase-0a'
                : n == 4
                    ? '../phase-1f'
                    : n >= 9 && args.contains('--current')
                        ? '../phase-1j'
                        : n == 10 && args.contains('--phase-1i')
                            ? '../phase-1i'
                            : '.';
    final name = 'level_${n.toString().padLeft(4, "0")}.json';
    final puzzle = PuzzleDefinition.fromJson(
      jsonDecode(File('$pack/levels/$name').readAsStringSync()),
    );
    final result = verifyPuzzle(puzzle);
    if (puzzle.id != name.split('.').first ||
        puzzle.difficulty !=
            const DifficultyGrader().grade(
              result,
              cellCount: puzzle.size * puzzle.size,
            ) ||
        jsonEncode(result.trace) !=
            File('$pack/traces/$name').readAsStringSync().trim()) {
      throw StateError('Failed verification for $name');
    }
    if (report || screened) {
      final grade = selectionReport(puzzle);
      if (screened && grade['resistant'] != true) {
        throw StateError('Failed resistance screen for $name');
      }
      if (report) rows[puzzle.id] = grade;
    }
    if (!report) {
      final chains = const DifficultyGrader().pacing(result).chains;
      stdout.writeln('$name ${puzzle.difficulty.band.name} $chains');
    }
  }
  if (!report) return;
  final results = summarizePlaytests(
    observations.isEmpty
        ? []
        : File(observations.single.substring('--observations='.length))
            .readAsLinesSync(),
    rows.keys.toSet(),
  );
  for (final entry in rows.entries) {
    stdout.writeln(
      jsonEncode({
        'id': entry.key,
        ...entry.value,
        if (observations.isNotEmpty) 'playtests': results[entry.key] ?? {},
      }),
    );
  }
}
