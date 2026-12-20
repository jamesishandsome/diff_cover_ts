# CLI Reference

## diff-cover

```bash
diff-cover [coverage_files...] [options]
```

Coverage files may be `lcov.info` or XML reports such as Cobertura, Clover, JaCoCo, or generic XML coverage.

| Option                               | Description                                                 |
| ------------------------------------ | ----------------------------------------------------------- |
| `--fail-on-no-coverage`              | Fail when changed lines exist but none match coverage data. |
| `--github-annotations-report <file>` | Write GitHub workflow annotations for uncovered ranges.     |
| `--annotations-type <type>`          | `notice`, `warning` (default) or `error`.                   |
| `--show-uncovered`                   | Print uncovered changed lines in the console report.        |
| `--expand-coverage-report`           | Fill missing report lines from previous line hits.          |
| `--src-roots <dirs...>`              | Source roots used for JaCoCo path resolution.               |

## diff-quality

```bash
diff-quality [reports...] --violations <driver> [options]
```

Supported drivers are `eslint`, `pylint`, `flake8`, `shellcheck`, `cppcheck`, `checkstyle`, and `findbugs`.

| Option                      | Description                                    |
| --------------------------- | ---------------------------------------------- |
| `--violations <driver>`     | Static analysis driver. Default: `eslint`.     |
| `--options <options>`       | Extra options passed to the driver command.    |
| `--report-root-path <path>` | Root path used to normalize report file paths. |

## Shared Options

Both thresholds use unrounded scores from 0 to 100. Requested reports are written even on failure. See the [2.1.0 release notes](/releases/v2.1.0) for examples.

| Option                          | Description                                                                     |
| ------------------------------- | ------------------------------------------------------------------------------- |
| `--compare-branch <branch>`     | Branch or ref to compare against. Default: `origin/main`.                       |
| `--fail-under <score>`          | Exit with code 1 if the diff score is lower than this value.                    |
| `--fail-under-file <score>`     | Require this minimum score for each measured file.                              |
| `--format <value>`              | Combine outputs, e.g. `html:coverage.html,json:coverage.json`.                  |
| `--html-report <file>`          | Write HTML.                                                                     |
| `--external-css-file <file>`    | Write and link a separate stylesheet.                                           |
| `--json-report <file>`          | Write JSON to a file or use `-` for JSON-only stdout.                           |
| `--markdown-report <file>`      | Write Markdown.                                                                 |
| `--github-summary`              | Append results to `GITHUB_STEP_SUMMARY`.                                        |
| `--debug`                       | Print matching diagnostics to stderr.                                           |
| `--quiet`                       | Suppress normal output and diagnostics, keeping failures and requested reports. |
| `--ignore-staged`               | Ignore staged changes.                                                          |
| `--ignore-unstaged`             | Ignore unstaged changes.                                                        |
| `--include-untracked`           | Include untracked files.                                                        |
| `--exclude <patterns...>`       | Exclude files by glob pattern.                                                  |
| `--include <patterns...>`       | Include files by glob pattern.                                                  |
| `--diff-range-notation <range>` | Use `...` or `..` Git range notation.                                           |
| `--ignore-whitespace`           | Ignore whitespace-only diff changes.                                            |
| `--config-file <file>`          | Read TOML configuration.                                                        |
| `--diff-file <file>`            | Read a saved diff file instead of running Git.                                  |
| `--total-percent-float`         | Print total percentages with two decimal places.                                |
