import 'dart:convert';

/// Summarizes anonymous, consented JSON lines from [lines] by current map
/// and experience. Reject unknown [ids] and unusable measurements so an
/// abandoned attempt cannot silently lower the median completion time.
Map<String, Map<String, Object>> summarizePlaytests(
  Iterable<String> lines,
  Set<String> ids,
) {
  final groups = <(String, String), List<Map<String, dynamic>>>{};
  const counts = ['seconds', 'stalls', 'hints', 'mistakes', 'misTaps'];
  for (final (index, line) in lines.indexed) {
    final row = jsonDecode(line);
    if (row is! Map<String, dynamic> ||
        !ids.contains(row['id']) ||
        !const {'beginner', 'experienced'}.contains(row['experience']) ||
        row['completed'] is! bool ||
        counts.any((key) => row[key] is! int || (row[key] as int) < 0) ||
        row['seconds'] == 0 ||
        (row['misTaps'] as int) > (row['mistakes'] as int) ||
        (row['firstSeconds'] == null
            ? row['completed'] == true
            : row['firstSeconds'] is! int ||
                (row['firstSeconds'] as int) < 0 ||
                (row['firstSeconds'] as int) > (row['seconds'] as int))) {
      throw FormatException('Invalid playtest at line ${index + 1}');
    }
    final key = (row['id'] as String, row['experience'] as String);
    (groups[key] ??= []).add(row);
  }

  final summary = <String, Map<String, Object>>{};
  for (final entry in groups.entries) {
    final (id, experience) = entry.key;
    final attempts = entry.value;
    final finished = attempts.where((row) => row['completed'] == true);

    /// Use measured [samples] only. Missing times stay absent from medians.
    double? median(Iterable<int> samples) {
      final sorted = samples.toList()..sort();
      if (sorted.isEmpty) return null;
      return (sorted[(sorted.length - 1) ~/ 2] + sorted[sorted.length ~/ 2]) /
          2;
    }

    (summary[id] ??= {})[experience] = {
      'attempts': attempts.length,
      'completed': finished.length,
      'solveSeconds': median(finished.map((row) => row['seconds'] as int)),
      'firstSeconds':
          median(attempts.map((row) => row['firstSeconds']).whereType<int>()),
      for (final key in ['stalls', 'hints', 'misTaps'])
        key: median(attempts.map((row) => row[key] as int)),
      'reasoningMistakes': median(
        attempts.map(
          (row) => (row['mistakes'] as int) - (row['misTaps'] as int),
        ),
      ),
    };
  }
  return summary;
}
