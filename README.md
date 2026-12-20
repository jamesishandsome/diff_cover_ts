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
- **Fail-under checks**: fail CI/CD pipelines when coverage or quality scores are below a threshold.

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
| `--json-report <file>`               | Generate a JSON report                                      | `null`        |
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
diff-quality eslint-report.txt --violations eslint --html-report quality.html
diff-quality eslint-report.txt --violations eslint --json-report quality.json
diff-quality eslint-report.txt --violations eslint --markdown-report quality.md
```

#### Options

| Option                          | Description                                                | Default       |
| :------------------------------ | :--------------------------------------------------------- | :------------ |
| `--violations <driver>`         | Quality driver to use                                      | `eslint`      |
| `--compare-branch <branch>`     | Branch to compare against                                  | `origin/main` |
| `--fail-under <score>`          | Return a non-zero exit code if quality is below this value | `0`           |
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
| `--json-report <file>`          | Generate a JSON report                                     | `null`        |
| `--markdown-report <file>`      | Generate a Markdown report                                 | `null`        |
| `--total-percent-float`         | Show total percentage rounded to 2 decimals                | `false`       |
| `-c, --config-file <file>`      | Read TOML configuration                                    | `null`        |

## Configuration

Both tools can read TOML configuration through `-c, --config-file`. Use `[tool.diff_cover]` for `diff-cover` and `[tool.diff_quality]` for `diff-quality`. Option names use snake_case in TOML.

```toml
[tool.diff_cover]
compare_branch = "origin/main"
fail_under = 90
exclude = ["dist/**", "docs/**"]
markdown_report = "coverage.md"

[tool.diff_quality]
violations = "eslint"
fail_under = 95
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

```bash
# Build all configured binary targets
bun run build:binary

# Limit local builds to selected Bun targets, useful on platforms where cross-target
# extraction is unavailable
BINARY_TARGETS=bun-windows-x64 bun run build:binary

# PowerShell equivalent
$env:BINARY_TARGETS = "bun-windows-x64"; bun run build:binary
```

## License

This project is licensed under the MIT License.
