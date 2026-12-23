-- Review only. Run through psql on an empty, isolated Skully database first.
\set ON_ERROR_STOP on
BEGIN;
\ir migrations/001_game.sql
\ir migrations/001_maps.sql
\ir migrations/001_operations.sql
COMMIT;
