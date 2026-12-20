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
- **阈值检查**：当覆盖率或质量得分低于阈值时让 CI/CD 失败。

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
| `--json-report <file>`               | 生成 JSON 报告                                           | `null`        |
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
diff-quality eslint-report.txt --violations eslint --html-report quality.html
diff-quality eslint-report.txt --violations eslint --json-report quality.json
diff-quality eslint-report.txt --violations eslint --markdown-report quality.md
```

#### 选项

| 选项                            | 描述                                 | 默认值        |
| :------------------------------ | :----------------------------------- | :------------ |
| `--violations <driver>`         | 使用的质量检查驱动                   | `eslint`      |
| `--compare-branch <branch>`     | 用于对比的基础分支                   | `origin/main` |
| `--fail-under <score>`          | 质量得分低于该值时返回非零退出码     | `0`           |
| `--ignore-staged`               | 忽略已暂存变更                       | `false`       |
| `--ignore-unstaged`             | 忽略未暂存变更                       | `false`       |
| `--include-untracked`           | 包含未跟踪文件                       | `false`       |
| `--exclude <patterns...>`       | 排除匹配 glob 的文件                 | `[]`          |
| `--include <patterns...>`       | 只包含匹配 glob 的文件               | `[]`          |
| `--options <options>`           | 传递给质量检查驱动的参数             | `null`        |
| `--report-root-path <path>`     | 用于将报告路径转成相对路径的根目录   | `null`        |
| `--diff-range-notation <range>` | Git diff range 写法（`...` 或 `..`） | `...`         |
| `--ignore-whitespace`           | 获取 git diff 时忽略空白             | `false`       |
| `--diff-file <file>`            | 从文件读取 diff，而不是调用 git      | `null`        |
| `--html-report <file>`          | 生成 HTML 报告                       | `null`        |
| `--json-report <file>`          | 生成 JSON 报告                       | `null`        |
| `--markdown-report <file>`      | 生成 Markdown 报告                   | `null`        |
| `--total-percent-float`         | 总百分比保留 2 位小数                | `false`       |
| `-c, --config-file <file>`      | 读取 TOML 配置                       | `null`        |

## 配置

两个工具都可以通过 `-c, --config-file` 读取 TOML 配置。`diff-cover` 使用 `[tool.diff_cover]`，`diff-quality` 使用 `[tool.diff_quality]`。TOML 中的选项名使用 snake_case。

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

```bash
# 构建所有已配置的二进制目标
bun run build:binary

# 将本地构建限制到指定 Bun 目标；适用于当前平台无法完成跨目标提取时
BINARY_TARGETS=bun-windows-x64 bun run build:binary

# PowerShell 写法
$env:BINARY_TARGETS = "bun-windows-x64"; bun run build:binary
```

## 许可证

本项目基于 MIT 许可证开源。
