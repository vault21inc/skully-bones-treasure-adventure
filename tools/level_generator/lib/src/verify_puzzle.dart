import 'dart:convert';
import 'dart:io';

import 'package:puzzle_core/puzzle_core.dart';

import 'candidate_generator.dart';

/// Checks untrusted pack data even when Dart constructor assertions are off.
///
/// [puzzle] must partition the grid into connected regions, have a unique
/// answer and store that exact answer in row order. Only candidate scans may
/// set [allowStall] to discard a stalled proof. Never export a stalled result.
SolveResult verifyPuzzle(PuzzleDefinition puzzle, {bool allowStall = false}) {
  final size = puzzle.size;
  final regions = puzzle.regions;
  final cells = regions.expand((region) => region.cells).toList();
  if (size < kMinPuzzleSize ||
      regions.length != size ||
      regions.map((region) => region.id).toSet().length != size ||
      cells.length != size * size ||
      cells.toSet().length != cells.length ||
      !cells.every(puzzle.cellIsInGrid) ||
      regions.any((region) => !region.isContiguous)) {
    throw StateError('Invalid island layout for ${puzzle.id}');
  }

  final answer = puzzle.solution.tokens;
  if (answer.length != size ||
      answer.indexed.any((entry) => entry.$1 != entry.$2.row) ||
      !answer.every(puzzle.cellIsInGrid) ||
      answer.map((cell) => cell.col).toSet().length != size) {
    throw StateError('Invalid answer shape for ${puzzle.id}');
  }
  if (!const PuzzleUniquenessFilter().accepts(puzzle)) {
    throw StateError('Expected one solution for ${puzzle.id}');
  }
  final proof = const StandardLogicSolver().solve(puzzle);
  if (!proof.solved && allowStall) return proof;
  final actual = proof.placedTokens;
  if (!proof.solved ||
      actual.length != size ||
      actual.toSet().length != size ||
      !answer.toSet().containsAll(actual)) {
    throw StateError('Answer does not match the proof for ${puzzle.id}');
  }
  return proof;
}

/// Decodes the search tools' row-major [grid] and comma-separated [indices].
/// Reject out-of-range indices before division can alias a negative value to
/// row zero. [id] identifies failures. The grade is filled in after solving.
PuzzleDefinition decodeCandidate(
  String id,
  String grid,
  String indices,
  int size,
) {
  final labels = grid.split('').toSet().toList();
  if (size < kMinPuzzleSize ||
      grid.length != size * size ||
      labels.length != size) {
    throw FormatException('Invalid grid for $id');
  }
  final answer = indices.split(',').map(int.parse).toList();
  if (answer.any((index) => index < 0 || index >= grid.length)) {
    throw FormatException('Invalid token index for $id');
  }
  return PuzzleDefinition(
    id: id,
    schemaVersion: kPuzzleSchemaVersion,
    size: size,
    regions: [
      for (final (i, label) in labels.indexed)
        Region(
          id: i,
          cells: {
            for (var j = 0; j < grid.length; j++)
              if (grid[j] == label) Cell(j ~/ size, j % size),
          },
        ),
    ],
    solution: PuzzleSolution([
      for (final x in answer) Cell(x ~/ size, x % size),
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
}

/// Writes the selected [puzzle] and its [proof] to the pack directories in
/// the working folder. Verify the graded payload before any write, then
/// re-read both files and check that the same answer and trace replay.
void exportPuzzle(PuzzleDefinition puzzle, SolveResult proof) {
  final id = puzzle.id;
  final grade = const DifficultyGrader()
      .grade(proof, cellCount: puzzle.size * puzzle.size);
  final payload =
      jsonEncode({...puzzle.toJson(), 'difficulty': grade.toJson()});
  final graded = PuzzleDefinition.fromJson(jsonDecode(payload));
  if (verifyPuzzle(graded) != proof || graded.difficulty != grade) {
    throw StateError('Invalid export for $id');
  }
  final level = File('levels/$id.json');
  final trace = File('traces/$id.json');
  level.writeAsStringSync('$payload\n');
  trace.writeAsStringSync('${jsonEncode(proof.trace)}\n');
  final saved = PuzzleDefinition.fromJson(jsonDecode(level.readAsStringSync()));
  if (saved != graded ||
      verifyPuzzle(saved) != proof ||
      jsonEncode(proof.trace) != trace.readAsStringSync().trim()) {
    throw StateError('Replay $id');
  }
}
