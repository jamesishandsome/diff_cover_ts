# Changelog

## [2.1.0](./docs/releases/v2.1.0.md)

### Added

- `diff-cover` and `diff-quality` can write Markdown reports with `--markdown-report`.
- `diff-cover` can write GitHub Actions annotations for uncovered lines with `--github-annotations-report`. Set `--annotations-type` to `notice`, `warning` (default), or `error`.
- `diff-cover` accepts `--html-report` and `--json-report` alongside `--format`. Explicit flags override the corresponding paths in `--format`.
- `BINARY_TARGETS` selects which Bun targets to compile for local binary builds.

### Fixed

- Both CLIs now include Git-quoted UTF-8 paths in reports and `--fail-under` checks, including when reading `--diff-file` ([#11](https://github.com/jamesishandsome/diff_cover_ts/issues/11)).
- Both CLIs now report the package version instead of `0.1.0` when invoked with `--version`.
- Markdown summaries now render singular and plural line counts without requiring translation tags.
- Binary builds now list failed artifacts and exit with a nonzero status if any target fails.

### Changed

- CI builds all configured binaries before publishing to npm.
- GitHub Releases use `docs/releases/<tag>.md` when available. Missing or blank notes fall back to automatic generation.
