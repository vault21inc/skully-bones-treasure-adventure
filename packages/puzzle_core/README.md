# puzzle_core

Pure Dart engine for Skully Bones Treasure Adventure — a 1-star Star Battle puzzle game.

This package owns:

- Core value types (`Cell`, `Region`, `PuzzleDefinition`, `PuzzleSolution`, ...).
- `PlacementValidator` and `SolutionValidator` — the two validation surfaces defined in [docs/data-model.md](../../docs/data-model.md).
- Solver-layer abstractions plus concrete implementations: `StandardCandidateGrid`, the five official deduction-family functions, `StandardLogicSolver`, `StandardUniquenessSolver`, and `DifficultyGrader`.

No Flutter imports. No platform-specific dependencies.

The [offline workflow](../../docs/phase-1k.md) runs the solver against the ten campaign fixtures, measures pacing and compares orientations. The browser loads only the selected level data.
