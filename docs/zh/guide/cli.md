# CLI 参考

## diff-cover

```bash
diff-cover [coverage_files...] [options]
```

覆盖率文件可以是 `lcov.info`，也可以是 Cobertura、Clover、JaCoCo 或通用 XML 报告。

| 选项                                 | 说明                                       |
| ------------------------------------ | ------------------------------------------ |
| `--fail-on-no-coverage`              | 有变更行但没有任何行匹配覆盖率数据时失败。 |
| `--github-annotations-report <file>` | 把未覆盖行范围写成 GitHub 工作流注解。     |
| `--annotations-type <type>`          | `notice`、`warning`（默认）或 `error`。    |
| `--show-uncovered`                   | 在控制台报告中显示未覆盖的变更行。         |
| `--expand-coverage-report`           | 根据上一行命中情况补全报告缺失行。         |
| `--src-roots <dirs...>`              | JaCoCo 路径解析使用的源码根目录。          |

## diff-quality

```bash
diff-quality [reports...] --violations <driver> [options]
```

支持的驱动包括 `eslint`、`pylint`、`flake8`、`shellcheck`、`cppcheck`、`checkstyle` 和 `findbugs`。

| 选项                        | 说明                             |
| --------------------------- | -------------------------------- |
| `--violations <driver>`     | 静态分析驱动，默认 `eslint`。    |
| `--options <options>`       | 传给驱动命令的额外选项。         |
| `--report-root-path <path>` | 用于规范化报告文件路径的根目录。 |

## 共享选项

两种阈值均为 0 到 100，比较时使用未舍入的分数。门禁失败时仍会写出指定的报告。示例见 [2.1.0 发布说明](/releases/v2.1.0)。

| 选项                            | 说明                                                             |
| ------------------------------- | ---------------------------------------------------------------- |
| `--compare-branch <branch>`     | 用于对比的分支或引用，默认 `origin/main`。                       |
| `--fail-under <score>`          | diff 得分低于该值时以退出码 1 结束。                             |
| `--fail-under-file <score>`     | 对每个有统计数据的文件设置最低得分。                             |
| `--format <value>`              | 同时输出多种格式，例如 `html:coverage.html,json:coverage.json`。 |
| `--html-report <file>`          | 输出 HTML。                                                      |
| `--external-css-file <file>`    | 输出独立样式表并在 HTML 中引用。                                 |
| `--json-report <file>`          | 输出 JSON，设为 `-` 时标准输出只包含 JSON。                      |
| `--markdown-report <file>`      | 输出 Markdown。                                                  |
| `--github-summary`              | 追加结果到 `GITHUB_STEP_SUMMARY`。                               |
| `--debug`                       | 在标准错误中打印匹配详情。                                       |
| `--quiet`                       | 隐藏常规输出和诊断，保留失败信息及指定报告。                     |
| `--ignore-staged`               | 忽略已暂存变更。                                                 |
| `--ignore-unstaged`             | 忽略未暂存变更。                                                 |
| `--include-untracked`           | 包含未跟踪文件。                                                 |
| `--exclude <patterns...>`       | 按 glob 排除文件。                                               |
| `--include <patterns...>`       | 按 glob 包含文件。                                               |
| `--diff-range-notation <range>` | 使用 `...` 或 `..` Git diff 范围。                               |
| `--ignore-whitespace`           | 忽略纯空白变更。                                                 |
| `--config-file <file>`          | 读取 TOML 配置。                                                 |
| `--diff-file <file>`            | 从保存的 diff 文件读取，而不是执行 Git。                         |
| `--total-percent-float`         | 总分保留两位小数。                                               |
