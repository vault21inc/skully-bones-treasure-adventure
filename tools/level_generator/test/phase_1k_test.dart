import 'dart:convert';
import 'dart:io';

import 'package:level_generator/level_generator.dart';
import 'package:puzzle_core/puzzle_core.dart';
import 'package:test/test.dart';

/// Use real mixed-size fixtures so a passing synthetic proof cannot conceal
/// a missing token in the command-line exporter or a grading regression.
void main() {
  final docs = Directory('docs/phase-1j').existsSync()
      ? Directory('docs').absolute.path
      : Directory('../../docs').absolute.path;

  /// Read [number] from the shipped comparison pack without rewriting it.
  PuzzleDefinition fixture(int number) => PuzzleDefinition.fromJson(
        jsonDecode(
          File(
            '$docs/phase-1j/levels/level_${number.toString().padLeft(4, '0')}.json',
          ).readAsStringSync(),
        ),
      );

  final hard = fixture(9);
  final master = fixture(10);
  test('Map 24 blind odds match the original and replacement audits', () {
    for (final current in [false, true]) {
      final pack = current ? 'phase-1k/resistance' : 'phase-1k';
      final puzzle = PuzzleDefinition.fromJson(
        jsonDecode(
          File('$docs/$pack/levels/level_0024.json').readAsStringSync(),
        ),
      );
      final row = selectionReport(puzzle);
      expect(row['resistant'], current);
      expect(row['minIsland'], current ? 6 : 3);
      expect(
        row['reachFive'],
        closeTo(current ? .021701389 : .245370370, 1e-8),
      );
      expect(row['clear'], closeTo(current ? .005161894 : .030924479, 1e-8));
    }
  });

  test('each resistance limit can independently veto a logical board', () {
    // Each real candidate violates exactly one of the three listed limits.
    for (final (line, failures) in [
      (
        '26397 0001113302215553026111532261555344665555466555774677757746777777 2,15,20,25,35,45,48,62',
        (false, false, true),
      ),
      (
        '16704 0000111122011113200111132222153322244537242445572444665744666667 1,12,16,30,35,45,55,58',
        (false, true, false),
      ),
      (
        '787 2225555555002555335500252553110422255331442225533144422257314642725733467777773366887777396688879999 5,10,29,34,48,52,67,71,83,96',
        (true, false, false),
      ),
    ]) {
      final [seed, grid, answer] = line.split(' ');
      final puzzle =
          decodeCandidate(seed, grid, answer, answer.split(',').length);
      verifyPuzzle(puzzle);
      final row = selectionReport(puzzle);
      final master = row['band'] == 'master';
      expect(row['minIsland'], greaterThanOrEqualTo(master ? 5 : 4));
      expect(
        (
          (row['atFloor'] as int) > 3,
          (row['reachFive'] as double) > (master ? .08 : .30),
          (row['clear'] as double) > (master ? .03 : .20),
        ),
        failures,
        reason: seed,
      );
      expect(row['resistant'], false);
    }
  });

  test('scores the same after reflection and relabeling', () {
    final report = selectionReport(hard);
    expect(report['peakRange'], [11, 19]);
    expect(report['band'], 'hard');
    expect(report['late'], 0);
    expect(report['variety'], 3);

    /// Reflect both islands and the answer across the vertical midline.
    Cell flip(Cell cell) => Cell(cell.row, hard.size - 1 - cell.col);
    final mirrored = PuzzleDefinition(
      id: hard.id,
      size: hard.size,
      schemaVersion: hard.schemaVersion,
      regions: [
        for (final r in hard.regions.reversed)
          Region(id: hard.size - r.id - 1, cells: r.cells.map(flip).toSet()),
      ],
      solution: PuzzleSolution(hard.solution.tokens.map(flip).toList()),
      difficulty: hard.difficulty,
    );
    expect(selectionReport(mirrored), report);
  });

  test('counts eliminations, excluding placements and housekeeping', () {
    final pacing = const DifficultyGrader().pacing(verifyPuzzle(master));
    expect(pacing.chains, [12, 3, 1, 11, 0, 0, 0, 1, 0, 0, 0, 0]);
    expect(pacing.variety, 4);
    expect(pacing.cascade, 4);
    expect(pacing.sustained, 4);
  });

  /// Encode [p] using the C++ search format. Supply [answer] to inject
  /// malformed solutions without relying on assertion-only constructors.
  String candidate(int seed, PuzzleDefinition p, List<int> answer) {
    final labels = List.filled(p.size * p.size, '');
    for (final r in p.regions) {
      for (final cell in r.cells) {
        labels[cell.row * p.size + cell.col] = String.fromCharCode(65 + r.id);
      }
    }
    return '$seed ${labels.join()} ${answer.join(',')}';
  }

  /// Convert row-indexed coordinates to flat search indices for [p].
  List<int> indices(PuzzleDefinition p) => [
        for (final c in p.solution.tokens) c.row * p.size + c.col,
      ];

  test(
      'CLI rejects malformed answers without assertions and replays valid exports',
      () {
    final dir = Directory.systemTemp.createTempSync('phase1k_');
    addTearDown(() => dir.deleteSync(recursive: true));
    Directory('${dir.path}/levels').createSync();
    Directory('${dir.path}/traces').createSync();

    /// Invoke the actual Dart script with [answer] and isolate all output.
    ProcessResult run(List<int> answer, String mode) {
      File('${dir.path}/input').writeAsStringSync(
        '${candidate(406, hard, answer)}\n${candidate(220, master, indices(master))}\n',
      );
      return Process.runSync(
        Platform.resolvedExecutable,
        ['$docs/phase-1f/verify.dart', mode, 'input'],
        workingDirectory: dir.path,
      );
    }

    final answer = indices(hard);
    final output = File('${dir.path}/levels/level_0009.json');
    for (final bad in [
      answer.take(9).toList(),
      [...answer, answer.last],
      [...answer]..[0] = answer[1],
      [...answer]
        ..[0] = answer[1]
        ..[1] = answer.first,
      [...answer]
        ..[0] = answer[1] % 10
        ..[1] = 10 + answer.first,
    ]) {
      final result = run(bad, '--phase-1j');
      expect(result.exitCode, isNot(0));
      expect(result.stderr, contains('level_0009'));
      expect(output.existsSync(), isFalse);
    }
    final rank = run(answer, '--rank');
    expect(rank.exitCode, 0, reason: rank.stderr.toString());
    final lines = const LineSplitter().convert(rank.stdout as String);
    expect(lines.map(jsonDecode), [
      {'seed': 406, ...selectionReport(hard)},
      {'seed': 220, ...selectionReport(master)},
    ]);
    expect(output.existsSync(), isFalse);
    final valid = run(answer, '--phase-1j');
    expect(valid.exitCode, 0, reason: valid.stderr.toString());
    expect(
      PuzzleDefinition.fromJson(jsonDecode(output.readAsStringSync())),
      hard,
    );
  });

  test('playtest summaries separate device mistakes and unfinished attempts',
      () {
    final row = {
      'id': hard.id,
      'experience': 'beginner',
      'completed': true,
      'seconds': 90,
      'firstSeconds': 10,
      'stalls': 2,
      'hints': 1,
      'mistakes': 3,
      'misTaps': 1,
    };
    final summary = summarizePlaytests([
      jsonEncode(row),
      jsonEncode(
        {...row, 'completed': false, 'firstSeconds': null, 'seconds': 5},
      ),
      jsonEncode({...row, 'experience': 'experienced', 'seconds': 45}),
    ], {
      hard.id,
    });
    expect(summary[hard.id]!['beginner'], {
      'attempts': 2,
      'completed': 1,
      'solveSeconds': 90,
      'firstSeconds': 10,
      'stalls': 2,
      'hints': 1,
      'reasoningMistakes': 2,
      'misTaps': 1,
    });
    expect(summary[hard.id]!['experienced'], containsPair('solveSeconds', 45));
    expect(
      () => summarizePlaytests([jsonEncode(row)], {master.id}),
      throwsFormatException,
    );
    expect(
      () => summarizePlaytests([
        jsonEncode({...row, 'misTaps': 4}),
      ], {
        hard.id,
      }),
      throwsFormatException,
    );
  });
}
