import 'dart:convert';
import 'dart:io';
import 'package:puzzle_core/puzzle_core.dart';
import 'package:level_generator/level_generator.dart';

/// Validate the experiment against the original Dart engine without modifying
/// it. Each input line supplies a seed, row-major region labels and sorted token
/// indices. Only the three selected levels are exported, with separate traces.
void main(List<String> args) {
  const selected = [663, 7862, 69];
  var passed = 0;
  final remaining = selected.toSet();
  for (final line in File(args.single).readAsLinesSync()) {
    final parts = line.split(' ');
    final seed = int.parse(parts[0]);
    final grid = parts[1];
    final n = selected.indexOf(seed) + 1;
    final id = 'level_000$n';
    final labels = grid.split('').toSet().toList();
    final p = PuzzleDefinition(
      id: id,
      schemaVersion: kPuzzleSchemaVersion,
      size: 8,
      regions: [
        for (var i = 0; i < 8; i++)
          Region(
            id: i,
            cells: {
              for (var j = 0; j < 64; j++)
                if (grid[j] == labels[i]) Cell(j ~/ 8, j % 8),
            },
          ),
      ],
      solution: PuzzleSolution([
        for (final x in parts[2].split(',').map(int.parse)) Cell(x ~/ 8, x % 8),
      ]),
      difficulty: DifficultyMetadata(
        band: Difficulty.easy,
        steps: 0,
        maxChainDepth: 0,
        families: {},
        firstPlacementDepth: 0,
        minCandidateDensity: 1,
      ),
    );
    if (!const PuzzleUniquenessFilter().accepts(p)) {
      throw StateError('Uniqueness $seed');
    }
    final result = const StandardLogicSolver().solve(p);
    final grade = const DifficultyGrader().grade(result, cellCount: 64);
    if (!result.solved ||
        grade.band != Difficulty.easy ||
        result.trace.length != 8 ||
        result.trace.any(
          (e) => e.family != DeductionFamily.giveawayCell || !e.isPlacement,
        ) ||
        !result.placedTokens.toSet().containsAll(p.solution.tokens)) {
      throw StateError('Logic $seed');
    }
    passed++;
    if (n == 0) continue;
    if (!remaining.remove(seed)) throw StateError('Repeated seed $seed');
    final level = File('levels/$id.json');
    final trace = File('traces/$id.json');
    level.writeAsStringSync(
      jsonEncode({...p.toJson(), 'difficulty': grade.toJson()}) + '\n',
    );
    trace.writeAsStringSync(jsonEncode(result.trace) + '\n');
    final saved = PuzzleDefinition.fromJson(
      jsonDecode(level.readAsStringSync()),
    );
    final replay = const StandardLogicSolver().solve(saved);
    if (!const PuzzleUniquenessFilter().accepts(saved) ||
        saved.difficulty != grade ||
        replay != result ||
        jsonEncode(replay.trace) != trace.readAsStringSync().trim()) {
      throw StateError('Replay $id');
    }
    print('$id $seed $grade');
  }
  if (remaining.isNotEmpty) throw StateError('Missing seeds $remaining');
  print('Verified $passed');
}
