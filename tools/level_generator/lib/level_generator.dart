/// Offline generator for verified Skully Bones level packs.
///
/// This library exposes the CLI parser and generation pipeline so milestone 4
/// can be developed with unit tests before the binary is used for long-running
/// pack generation.
library;

export 'src/candidate_generator.dart';
export 'src/cli.dart';
export 'src/generator_config.dart';
export 'src/guess_resistance.dart';
export 'src/level_generation_pipeline.dart';
export 'src/level_pack.dart';
export 'src/observations.dart';
export 'src/placement_generator.dart';
export 'src/region_generator.dart';
export 'src/selection.dart';
export 'src/verify_puzzle.dart';
