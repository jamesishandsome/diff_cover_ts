# diff-cover-ts

<div align="center">

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![npm version](https://img.shields.io/npm/v/diff-cover.svg)](https://www.npmjs.com/package/diff-cover)
[![npm downloads](https://img.shields.io/npm/dm/diff-cover.svg)](https://www.npmjs.com/package/diff-cover)
[![CI](https://github.com/jamesishandsome/diff_cover_ts/actions/workflows/ci.yml/badge.svg)](https://github.com/jamesishandsome/diff_cover_ts/actions/workflows/ci.yml)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue.svg)](https://www.typescriptlang.org/)
[![Bun](https://img.shields.io/badge/Bun-1.0-orange.svg)](https://bun.sh/)
[![Code Style](https://img.shields.io/badge/code%20style-oxlint-green)](https://github.com/oxc-project/oxc)

**A high-performance TypeScript port of the [diff_cover](https://github.com/Bachmann1234/diff_cover) tool.**

_Automatically find lines of code in your git diff that are missing test coverage or quality checks._

[English](./README.md) | [简体中文](./README_zh.md)

[Changelog](./CHANGELOG.md) | [v2.1.0 release notes](./docs/releases/v2.1.0.md)

</div>

---

## Table of Contents

- [Introduction](#introduction)
- [Features](#features)
- [Installation](#installation)
- [Usage](#usage)
  - [Diff Cover](#diff-cover)
  - [Diff Quality](#diff-quality)
- [CI Checks](#ci-checks)
- [Configuration](#configuration)
- [Development](#development)
- [License](#license)

## Introduction

`diff_cover_ts` helps you maintain high code quality by focusing on what matters most: **the code you just changed**. Instead of failing builds because of low legacy coverage, this tool checks only modified lines.

It compares your current branch with a base branch, such as `origin/main`, and reports coverage or quality gaps only for changed lines.

## Features

- **Precision coverage**: report test coverage only for modified lines in a git diff.
- **Quality gate**: enforce static-analysis checks only on changed code.
- **Auto-configuration**: detect `vite.config.ts/js` or `vitest.config.ts/js` coverage report paths.
- **Coverage formats**: support `lcov`, `cobertura`, `clover`, `jacoco`, and generic XML reports.
- **Report outputs**: write console, HTML, JSON, Markdown, and GitHub annotation reports.
- **CI checks**: enforce overall and per-file thresholds and append results to a GitHub Actions job summary.

## Installation

```bash
# Using npm globally
npm install -g diff-cover

# Using Bun globally
bun add -g diff-cover

# Using npm as a dev dependency
npm install diff-cover --save-dev
```

Check the installed version:

```bash
diff-cover --version
diff-quality --version
```

## Usage

### Diff Cover

Automatically identify modified lines that lack test coverage.

#### Auto Configuration (Recommended)

If you use **Vite** or **Vitest**, run:

```bash
diff-cover
```

The tool parses your config files to locate coverage reports and infer the report format.

#### Manual Usage

```bash
diff-cover coverage/lcov.info
# OR
diff-cover coverage/cobertura.xml
```

#### Report Outputs

```bash
# HTML / JSON aliases
diff-cover coverage/lcov.info --html-report coverage.html --json-report coverage.json

# Markdown
diff-cover coverage/lcov.info --markdown-report coverage.md

# GitHub workflow annotations
diff-cover coverage/lcov.info --github-annotations-report annotations.txt --annotations-type warning

# Backward-compatible format option
diff-cover coverage/lcov.info --format html:coverage.html,json:coverage.json
```

`--html-report` and `--json-report` are aliases for the corresponding `--format` entries. If both forms are provided, the explicit alias flag takes precedence.

#### Options

| Option                               | Description                                                 | Default       |
| :----------------------------------- | :---------------------------------------------------------- | :------------ |
| `--compare-branch <branch>`          | Branch to compare against                                   | `origin/main` |
| `--fail-under <score>`               | Return a non-zero exit code if coverage is below this value | `0`           |
| `--fail-under-file <score>`          | Minimum coverage for each measured file                     | `0`           |
| `--fail-on-no-coverage`              | Fail if no changed lines match coverage data                | `false`       |
| `--github-summary`                   | Append the result to `GITHUB_STEP_SUMMARY`                  | `false`       |
| `--debug`                            | Print matching diagnostics to stderr                        | `false`       |
| `-q, --quiet`                        | Suppress normal console output and diagnostics              | `false`       |
| `--show-uncovered`                   | Print uncovered lines to the console                        | `false`       |
| `--expand-coverage-report`           | Append missing lines based on previous line hits            | `false`       |
| `--ignore-staged`                    | Ignore staged changes in the diff                           | `false`       |
| `--ignore-unstaged`                  | Ignore unstaged changes in the diff                         | `false`       |
| `--include-untracked`                | Include untracked files in the analysis                     | `false`       |
| `--exclude <patterns...>`            | Exclude files matching glob patterns                        | `[]`          |
| `--include <patterns...>`            | Include files matching glob patterns                        | `[]`          |
| `--src-roots <directories...>`       | Source directories for JaCoCo coverage reports              | Java defaults |
| `--diff-range-notation <range>`      | Git diff range notation (`...` or `..`)                     | `...`         |
| `--ignore-whitespace`                | Ignore whitespace when collecting git diffs                 | `false`       |
| `--diff-file <file>`                 | Read a diff from a file instead of invoking git             | `null`        |
| `--format <format:path,...>`         | Backward-compatible report output map                       | `{}`          |
| `--html-report <file>`               | Generate an HTML report                                     | `null`        |
| `--json-report <file>`               | Write JSON to a file or `-` for stdout                      | `null`        |
| `--external-css-file <file>`         | Write a separate stylesheet for the HTML report             | `null`        |
| `--markdown-report <file>`           | Generate a Markdown report                                  | `null`        |
| `--github-annotations-report <file>` | Generate GitHub annotation lines for missing coverage       | `null`        |
| `--annotations-type <type>`          | GitHub annotation type (`notice`, `warning`, or `error`)    | `warning`     |
| `--total-percent-float`              | Show total percentage rounded to 2 decimals                 | `false`       |
| `-c, --config-file <file>`           | Read TOML configuration                                     | `null`        |

### Diff Quality

Run static-analysis tools and report violations only on modified lines.

```bash
diff-quality report.txt --violations <driver>
```

#### Supported Drivers

- `eslint`
- `pylint`
- `flake8`
- `shellcheck`
- `cppcheck`
- `checkstyle`
- `findbugs`

#### Report Outputs

```bash
diff-quality eslint-report.txt --violations eslint --html-report reports/quality.html --json-report reports/quality.json --markdown-report reports/quality.md
```

#### Options

| Option                          | Description                                                | Default       |
| :------------------------------ | :--------------------------------------------------------- | :------------ |
| `--violations <driver>`         | Quality driver to use                                      | `eslint`      |
| `--compare-branch <branch>`     | Branch to compare against                                  | `origin/main` |
| `--fail-under <score>`          | Return a non-zero exit code if quality is below this value | `0`           |
| `--fail-under-file <score>`     | Minimum quality for each measured file                     | `0`           |
| `--github-summary`              | Append the result to `GITHUB_STEP_SUMMARY`                 | `false`       |
| `--debug`                       | Print diff and matching diagnostics to stderr              | `false`       |
| `-q, --quiet`                   | Suppress normal console output and diagnostics             | `false`       |
| `--format <format:path,...>`    | Select HTML, JSON and Markdown output paths                | `{}`          |
| `--external-css-file <file>`    | Write a separate stylesheet for the HTML report            | `null`        |
| `--ignore-staged`               | Ignore staged changes in the diff                          | `false`       |
| `--ignore-unstaged`             | Ignore unstaged changes in the diff                        | `false`       |
| `--include-untracked`           | Include untracked files                                    | `false`       |
| `--exclude <patterns...>`       | Exclude files matching glob patterns                       | `[]`          |
| `--include <patterns...>`       | Include files matching glob patterns                       | `[]`          |
| `--options <options>`           | Pass options to the quality driver                         | `null`        |
| `--report-root-path <path>`     | Root path used to relativize report paths                  | `null`        |
| `--diff-range-notation <range>` | Git diff range notation (`...` or `..`)                    | `...`         |
| `--ignore-whitespace`           | Ignore whitespace when collecting git diffs                | `false`       |
| `--diff-file <file>`            | Read a diff from a file instead of invoking git            | `null`        |
| `--html-report <file>`          | Generate an HTML report                                    | `null`        |
| `--json-report <file>`          | Write JSON to a file or `-` for stdout                     | `null`        |
| `--markdown-report <file>`      | Generate a Markdown report                                 | `null`        |
| `--total-percent-float`         | Show total percentage rounded to 2 decimals                | `false`       |
| `-c, --config-file <file>`      | Read TOML configuration                                    | `null`        |

## CI Checks

```bash
diff-cover coverage/lcov.info --fail-under 85 --fail-under-file 60 --fail-on-no-coverage
diff-quality eslint-report.txt --fail-under 95 --fail-under-file 80
diff-cover coverage/lcov.info --debug --json-report - > result.json
```

Both thresholds accept decimal percentages from 0 to 100. Checks use unrounded scores, regardless of display precision. A score equal to the threshold passes. Only files with measured changed lines participate in the per-file check. A failed check exits with `1` **after** writing requested reports. Output directories are created automatically.

| Coverage input or diff                                                | Default          | `--fail-on-no-coverage` |
| --------------------------------------------------------------------- | ---------------- | ----------------------- |
| No added or modified lines after filtering (including deletions only) | Pass             | Pass                    |
| Changed lines exist but none match a valid report                     | Warn and pass    | Fail                    |
| At least one changed line is measured                                 | Check thresholds | Check thresholds        |
| Invalid input, including a report with no supported line records      | Fail             | Fail                    |

Each input must contain LCOV `SF` and `DA` records or supported XML line data. Do not mix LCOV and XML in one run. For JSON consumers, check `num_changed_lines` and `total_num_lines` to distinguish no changes from no matches. The legacy score for zero measured lines is `100`.

Use `--debug` to inspect the diff source, matched count, excluded paths and unmatched paths on stderr. `--quiet` suppresses diagnostics, warnings and the default text report, but keeps errors, failures and requested output. `--json-report -` reserves stdout for JSON. Both tools accept `--format html:path,json:path,markdown:path`; `diff-cover` also accepts `github-annotations:path`. Unknown formats and missing paths are errors.

### GitHub Actions

Run after installing the CLI, generating coverage and fetching the comparison branch with enough history to find the merge base:

```yaml
- name: Check changed lines
  run: |
    diff-cover coverage/lcov.info --compare-branch origin/main --fail-under 85 --fail-under-file 60 --fail-on-no-coverage --github-summary --markdown-report reports/coverage.md
```

`--github-summary` appends a Markdown table and gate result to `GITHUB_STEP_SUMMARY` even when a threshold fails. It does not require a token. Outside Actions, set that variable to a writable file path or omit the flag. A missing variable is an error.

## Configuration

Both tools can read TOML configuration through `-c, --config-file`. Use `[tool.diff_cover]` for `diff-cover` and `[tool.diff_quality]` for `diff-quality`. Option names use snake_case in TOML.

Explicit CLI arguments override TOML, which overrides defaults. Within each layer a dedicated report flag wins over the corresponding `--format` entry.

```toml
[tool.diff_cover]
compare_branch = "origin/main"
fail_under = 90
fail_under_file = 60
fail_on_no_coverage = true
exclude = ["dist/**", "docs/**"]
markdown_report = "coverage.md"

[tool.diff_quality]
violations = "eslint"
fail_under = 95
fail_under_file = 80
include = ["src/**"]
markdown_report = "quality.md"
```

```bash
diff-cover coverage/lcov.info -c pyproject.toml
diff-quality eslint-report.txt -c pyproject.toml
```

## Development

### Setup

```bash
bun install
```

### Testing

```bash
bun test
bun test --coverage
```

### Code Quality

```bash
bun run lint
bun run format:check
bun run format
bun run build
```

### Binary Release Build

`bun run build` writes the npm CLI entry points and shared JS chunks to `dist/`. Standalone binaries go to `release/` for GitHub Releases and are excluded from npm. Check the package contents with `npm pack --dry-run`.

```bash
# Build all configured binary targets
bun run build:binary

# Limit local builds to selected Bun targets, useful on platforms where cross-target
# extraction is unavailable
BINARY_TARGETS=bun-windows-x64 bun run build:binary

# PowerShell equivalent
$env:BINARY_TARGETS = "bun-windows-x64"; bun run build:binary
```

### Documentation and Publishing

Run `bun run docs:dev` for local preview and `bun run docs:build` for validation. Deploy Docs publishes the VitePress site to the `docs` branch on pushes to `main` or `master`.

Before tagging, run CI manually on `main` to check npm authentication. Tag builds verify the version and all binaries before publishing the packaged tarball. Local `npm publish` runs `bun run build` via `prepublishOnly`.

## License

This project is licensed under the MIT License.
