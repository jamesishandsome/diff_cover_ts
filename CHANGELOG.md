# Changelog

## [2.1.0](./docs/releases/v2.1.0.md)

### Added

- Both CLIs support `--fail-under-file`, `--debug`, `--json-report -` and GitHub Actions job summaries via `--github-summary`.
- `diff-cover --fail-on-no-coverage` fails when changed lines exist but none match coverage data. By default this produces a warning.
- `diff-quality` can write HTML, JSON and Markdown together, including through `--format`. Both CLIs create missing report directories.
- `diff-cover` and `diff-quality` can write Markdown reports with `--markdown-report`.
- `diff-cover` can write GitHub Actions annotations for uncovered lines with `--github-annotations-report`. Set `--annotations-type` to `notice`, `warning` (default), or `error`.
- `diff-cover` accepts `--html-report` and `--json-report` alongside `--format`. Explicit flags override the corresponding paths in `--format`.
- `BINARY_TARGETS` selects which Bun targets to compile for local binary builds.

### Fixed

- Requested reports are written before a failed threshold check exits. `--quiet` suppresses normal output without hiding failures or requested JSON.
- Explicit CLI arguments override TOML values; implicit CLI defaults no longer mask configuration.
- Relative exclusion globs such as `docs/**` now match repository paths. Empty include and exclude lists no longer hide all changes.
- Invalid thresholds, unsupported output formats and coverage inputs without usable line records now produce errors instead of silently passing.
- Both CLIs now include Git-quoted UTF-8 paths in reports and `--fail-under` checks, including when reading `--diff-file` ([#11](https://github.com/jamesishandsome/diff_cover_ts/issues/11)).
- Both CLIs now report the package version instead of `0.1.0` when invoked with `--version`.
- Markdown summaries now render singular and plural line counts without requiring translation tags.
- Binary builds now list failed artifacts and exit with a nonzero status if any target fails.

### Changed

- Thresholds compare unrounded percentages; `--total-percent-float` controls display only.
- npm includes only JS entry points and shared chunks from `dist/`. GitHub Release binaries now come from `release/`.
- CI builds all configured binaries before publishing to npm.
- GitHub Releases use `docs/releases/<tag>.md` when available. Missing or blank notes fall back to automatic generation.
