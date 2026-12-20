# diff-cover-ts

<div align="center">

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![npm version](https://img.shields.io/npm/v/diff-cover.svg)](https://www.npmjs.com/package/diff-cover)
[![npm downloads](https://img.shields.io/npm/dm/diff-cover.svg)](https://www.npmjs.com/package/diff-cover)
[![CI](https://github.com/jamesishandsome/diff_cover_ts/actions/workflows/ci.yml/badge.svg)](https://github.com/jamesishandsome/diff_cover_ts/actions/workflows/ci.yml)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue.svg)](https://www.typescriptlang.org/)
[![Bun](https://img.shields.io/badge/Bun-1.0-orange.svg)](https://bun.sh/)
[![Code Style](https://img.shields.io/badge/code%20style-oxlint-green)](https://github.com/oxc-project/oxc)

**一个高性能的 TypeScript 版 [diff_cover](https://github.com/Bachmann1234/diff_cover) 工具。**

_自动检查 git diff 中新增或修改的代码行是否缺少测试覆盖率，或是否存在质量问题。_

[English](./README.md) | [简体中文](./README_zh.md)

[更新日志](./CHANGELOG.md) | [v2.1.0 发布说明](./docs/releases/v2.1.0.md)

</div>

---

## 目录

- [简介](#简介)
- [功能](#功能)
- [安装](#安装)
- [使用](#使用)
  - [Diff Cover](#diff-cover)
  - [Diff Quality](#diff-quality)
- [CI 检查](#ci-检查)
- [配置](#配置)
- [开发](#开发)
- [许可证](#许可证)

## 简介

`diff_cover_ts` 通过聚焦**刚刚修改的代码**来帮助你保持高质量标准。它不会因为历史代码覆盖率较低而失败，而是只检查本次变更涉及的代码行。

它会将当前分支与基础分支（例如 `origin/main`）比较，并只报告修改行上的覆盖率或质量缺口。

## 功能

- **精准覆盖率**：只报告 git diff 中修改行的测试覆盖率。
- **质量门禁**：只对修改过的代码执行静态分析质量检查。
- **自动配置**：检测 `vite.config.ts/js` 或 `vitest.config.ts/js` 中的覆盖率报告路径。
- **覆盖率格式**：支持 `lcov`、`cobertura`、`clover`、`jacoco` 和通用 XML 报告。
- **报告输出**：支持控制台、HTML、JSON、Markdown 和 GitHub annotation 报告。
- **CI 检查**：支持整体和单文件阈值，并可将结果追加到 GitHub Actions 任务摘要。

## 安装

```bash
# 使用 npm 全局安装
npm install -g diff-cover

# 使用 Bun 全局安装
bun add -g diff-cover

# 作为项目开发依赖安装
npm install diff-cover --save-dev
```

查看已安装版本：

```bash
diff-cover --version
diff-quality --version
```

## 使用

### Diff Cover

自动识别 diff 中缺少测试覆盖率的修改行。

#### 自动配置（推荐）

如果你使用 **Vite** 或 **Vitest**，直接运行：

```bash
diff-cover
```

工具会解析配置文件，定位覆盖率报告并推断报告格式。

#### 手动使用

```bash
diff-cover coverage/lcov.info
# 或
diff-cover coverage/cobertura.xml
```

#### 报告输出

```bash
# HTML / JSON 别名
diff-cover coverage/lcov.info --html-report coverage.html --json-report coverage.json

# Markdown
diff-cover coverage/lcov.info --markdown-report coverage.md

# GitHub workflow annotations
diff-cover coverage/lcov.info --github-annotations-report annotations.txt --annotations-type warning

# 向后兼容的 format 参数
diff-cover coverage/lcov.info --format html:coverage.html,json:coverage.json
```

`--html-report` 和 `--json-report` 是对应 `--format` 项的别名。如果两种写法同时出现，显式别名参数优先。

#### 选项

| 选项                                 | 描述                                                     | 默认值        |
| :----------------------------------- | :------------------------------------------------------- | :------------ |
| `--compare-branch <branch>`          | 用于对比的基础分支                                       | `origin/main` |
| `--fail-under <score>`               | 覆盖率低于该值时返回非零退出码                           | `0`           |
| `--fail-under-file <score>`          | 每个有可统计变更行的文件的最低覆盖率                     | `0`           |
| `--fail-on-no-coverage`              | 有变更行但完全匹配不到覆盖率数据时失败                   | `false`       |
| `--github-summary`                   | 将结果追加到 `GITHUB_STEP_SUMMARY`                       | `false`       |
| `--debug`                            | 将匹配诊断输出到标准错误                                 | `false`       |
| `-q, --quiet`                        | 隐藏常规控制台输出和诊断信息                             | `false`       |
| `--show-uncovered`                   | 在控制台打印未覆盖行                                     | `false`       |
| `--expand-coverage-report`           | 基于上一行命中情况追加缺失行                             | `false`       |
| `--ignore-staged`                    | 忽略已暂存变更                                           | `false`       |
| `--ignore-unstaged`                  | 忽略未暂存变更                                           | `false`       |
| `--include-untracked`                | 分析未跟踪文件                                           | `false`       |
| `--exclude <patterns...>`            | 排除匹配 glob 的文件                                     | `[]`          |
| `--include <patterns...>`            | 只包含匹配 glob 的文件                                   | `[]`          |
| `--src-roots <directories...>`       | JaCoCo 覆盖率报告的源码目录                              | Java 默认值   |
| `--diff-range-notation <range>`      | Git diff range 写法（`...` 或 `..`）                     | `...`         |
| `--ignore-whitespace`                | 获取 git diff 时忽略空白                                 | `false`       |
| `--diff-file <file>`                 | 从文件读取 diff，而不是调用 git                          | `null`        |
| `--format <format:path,...>`         | 向后兼容的报告输出映射                                   | `{}`          |
| `--html-report <file>`               | 生成 HTML 报告                                           | `null`        |
| `--json-report <file>`               | 输出 JSON 到文件，传 `-` 则写入标准输出                  | `null`        |
| `--external-css-file <file>`         | 为 HTML 报告生成独立样式表                               | `null`        |
| `--markdown-report <file>`           | 生成 Markdown 报告                                       | `null`        |
| `--github-annotations-report <file>` | 生成缺失覆盖率的 GitHub annotation 行                    | `null`        |
| `--annotations-type <type>`          | GitHub annotation 类型（`notice`、`warning` 或 `error`） | `warning`     |
| `--total-percent-float`              | 总百分比保留 2 位小数                                    | `false`       |
| `-c, --config-file <file>`           | 读取 TOML 配置                                           | `null`        |

### Diff Quality

运行静态分析工具，并只报告修改行上的违规项。

```bash
diff-quality report.txt --violations <driver>
```

#### 支持的驱动

- `eslint`
- `pylint`
- `flake8`
- `shellcheck`
- `cppcheck`
- `checkstyle`
- `findbugs`

#### 报告输出

```bash
diff-quality eslint-report.txt --violations eslint --html-report reports/quality.html --json-report reports/quality.json --markdown-report reports/quality.md
```

#### 选项

| 选项                            | 描述                                    | 默认值        |
| :------------------------------ | :-------------------------------------- | :------------ |
| `--violations <driver>`         | 使用的质量检查驱动                      | `eslint`      |
| `--compare-branch <branch>`     | 用于对比的基础分支                      | `origin/main` |
| `--fail-under <score>`          | 质量得分低于该值时返回非零退出码        | `0`           |
| `--fail-under-file <score>`     | 每个有可统计变更行的文件的最低质量得分  | `0`           |
| `--github-summary`              | 将结果追加到 `GITHUB_STEP_SUMMARY`      | `false`       |
| `--debug`                       | 将匹配诊断输出到标准错误                | `false`       |
| `-q, --quiet`                   | 隐藏常规控制台输出和诊断信息            | `false`       |
| `--format <format:path,...>`    | 指定 HTML、JSON 和 Markdown 输出路径    | `{}`          |
| `--external-css-file <file>`    | 为 HTML 报告生成独立样式表              | `null`        |
| `--ignore-staged`               | 忽略已暂存变更                          | `false`       |
| `--ignore-unstaged`             | 忽略未暂存变更                          | `false`       |
| `--include-untracked`           | 包含未跟踪文件                          | `false`       |
| `--exclude <patterns...>`       | 排除匹配 glob 的文件                    | `[]`          |
| `--include <patterns...>`       | 只包含匹配 glob 的文件                  | `[]`          |
| `--options <options>`           | 传递给质量检查驱动的参数                | `null`        |
| `--report-root-path <path>`     | 用于将报告路径转成相对路径的根目录      | `null`        |
| `--diff-range-notation <range>` | Git diff range 写法（`...` 或 `..`）    | `...`         |
| `--ignore-whitespace`           | 获取 git diff 时忽略空白                | `false`       |
| `--diff-file <file>`            | 从文件读取 diff，而不是调用 git         | `null`        |
| `--html-report <file>`          | 生成 HTML 报告                          | `null`        |
| `--json-report <file>`          | 输出 JSON 到文件，传 `-` 则写入标准输出 | `null`        |
| `--markdown-report <file>`      | 生成 Markdown 报告                      | `null`        |
| `--total-percent-float`         | 总百分比保留 2 位小数                   | `false`       |
| `-c, --config-file <file>`      | 读取 TOML 配置                          | `null`        |

## CI 检查

```bash
diff-cover coverage/lcov.info --fail-under 85 --fail-under-file 60 --fail-on-no-coverage
diff-quality eslint-report.txt --fail-under 95 --fail-under-file 80
diff-cover coverage/lcov.info --debug --json-report - > result.json
```

整体和单文件阈值都接受 0 到 100 之间的数字，可带小数。检查使用未舍入的分数，不受显示精度影响；等于阈值时通过。单文件阈值只检查有可统计变更行的文件。工具会自动创建报告目录，**写完所有指定报告后**才因未达标返回退出码 `1`。

| 覆盖率输入或变更情况                 | 默认行为   | `--fail-on-no-coverage` |
| ------------------------------------ | ---------- | ----------------------- |
| 筛选后没有新增或修改行，包括纯删除   | 通过       | 通过                    |
| 有变更行，但没有任何一行匹配有效报告 | 警告并通过 | 失败                    |
| 至少一行匹配覆盖率数据               | 检查阈值   | 检查阈值                |
| 报告无效，包括没有受支持的行记录     | 失败       | 失败                    |

每份覆盖率报告都必须包含 LCOV 的 `SF` 和 `DA` 记录，或受支持的 XML 行数据。一次运行不能混用 LCOV 和 XML。JSON 使用方可以结合 `num_changed_lines` 和 `total_num_lines` 区分没有变更和未匹配；没有可统计行时，JSON 分数为兼容旧版本仍返回 `100`。

用 `--debug` 在标准错误中查看 diff 来源、匹配数量、被排除及未匹配的路径。`--quiet` 隐藏常规报告、警告及调试信息，保留错误、失败原因和显式请求的输出。使用 `--json-report -` 时，标准输出只有 JSON。两个工具都支持 `--format html:路径,json:路径,markdown:路径`，`diff-cover` 还支持 `github-annotations:路径`。未知格式或缺少输出路径会报错。

### GitHub Actions

安装 CLI、生成覆盖率报告，并拉取对比分支和足以找到共同祖先的 Git 历史后，添加以下步骤：

```yaml
- name: Check changed lines
  run: |
    diff-cover coverage/lcov.info --compare-branch origin/main --fail-under 85 --fail-under-file 60 --fail-on-no-coverage --github-summary --markdown-report reports/coverage.md
```

`--github-summary` 将 Markdown 表格和检查结论追加到 `GITHUB_STEP_SUMMARY`，即使未达标也会写入，无需额外的 GitHub Token。在 Actions 之外，请将此环境变量设为可写的文件路径，或省略该选项。显式请求摘要却未设置环境变量时会报错。

## 配置

两个工具都可以通过 `-c, --config-file` 读取 TOML 配置。`diff-cover` 使用 `[tool.diff_cover]`，`diff-quality` 使用 `[tool.diff_quality]`。TOML 中的选项名使用 snake_case。

优先级为：显式命令行参数 > TOML 配置 > 默认值。在同一来源中，专用报告参数优先于对应的 `--format` 项。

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

## 开发

### 环境设置

```bash
bun install
```

### 测试

```bash
bun test
bun test --coverage
```

### 代码质量

```bash
bun run lint
bun run format:check
bun run format
bun run build
```

### 二进制发布构建

`bun run build` 将 npm 的 CLI 入口和共享 JS 文件输出到 `dist/`。GitHub Release 使用的独立可执行文件输出到 `release/`，不进入 npm 包。可用 `npm pack --dry-run` 检查包内容。

```bash
# 构建所有已配置的二进制目标
bun run build:binary

# 将本地构建限制到指定 Bun 目标；适用于当前平台无法完成跨目标提取时
BINARY_TARGETS=bun-windows-x64 bun run build:binary

# PowerShell 写法
$env:BINARY_TARGETS = "bun-windows-x64"; bun run build:binary
```

### 文档与发布

用 `bun run docs:dev` 本地预览，`bun run docs:build` 验证构建。推送到 `main` 或 `master` 后，Deploy Docs 会把 VitePress 站点发布到 `docs` 分支。

打标签前，在 `main` 上手动运行 CI 检查 npm 身份。标签构建会核对版本和全部二进制文件，再发布打包好的 npm 压缩包。本地 `npm publish` 会通过 `prepublishOnly` 执行 `bun run build`。

## 许可证

本项目基于 MIT 许可证开源。
