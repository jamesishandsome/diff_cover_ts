import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Command } from "commander";
import { Tool } from "./config_parser";
import type { GitDiffReporter } from "./diff_reporter";
import { GitPathTool } from "./git_path";
import type { BaseViolationReporter } from "./violations_reporter";
import {
  GitHubAnnotationReportGenerator,
  HtmlQualityReportGenerator,
  HtmlReportGenerator,
  JsonReportGenerator,
  MarkdownQualityReportGenerator,
  MarkdownReportGenerator,
  StringQualityReportGenerator,
  StringReportGenerator,
  TemplateReportGenerator,
} from "./report_generator";

export function addReportOptions(program: Command) {
  program
    .option(
      "--format <value>",
      "Report formats and paths, e.g. html:report.html,json:report.json",
      (value: string, previous: string[] = []) => [...previous, value],
    )
    .option("--html-report <file>", "Write HTML report to this file")
    .option("--json-report <file>", "Write JSON report to a file or - for stdout")
    .option("--markdown-report <file>", "Write Markdown report to this file")
    .option("--external-css-file <filename>", "Write HTML report CSS into an external file")
    .option("--fail-under <score>", "Minimum overall score (0-100)")
    .option("--fail-under-file <score>", "Minimum score for each measured file (0-100)")
    .option("--github-summary", "Append a Markdown summary to GITHUB_STEP_SUMMARY")
    .option("--debug", "Print diff and report matching diagnostics to stderr")
    .option("-q, --quiet", "Only print errors, failures and explicitly requested reports");
}

function debugReport(
  diff: GitDiffReporter,
  report: TemplateReportGenerator,
  config: Record<string, any>,
) {
  const changed = diff.srcPathsChanged();
  const matched = new Set(report.srcPaths());
  const unmatched = changed.filter((file) => !matched.has(file) && diff.linesChanged(file).length);
  console.error(`[debug] Git root: ${GitPathTool.root || "(none)"}`);
  console.error(
    config.diffFile
      ? `[debug] Diff file: ${config.diffFile}`
      : `[debug] Compare branch: ${config.compareBranch}`,
  );
  console.error(`[debug] Report: ${report.coverageReportName()}`);
  console.error(`[debug] Changed files: ${changed.length + diff.excludedPaths.size}`);
  console.error(`[debug] Matched files: ${matched.size}`);
  console.error(`[debug] Excluded files: ${diff.excludedPaths.size}`);
  for (const file of diff.excludedPaths) console.error(`[debug]   ${file}`);
  console.error(`[debug] Unmatched files: ${unmatched.length}`);
  for (const file of unmatched) console.error(`[debug]   ${file}`);
}

function displayScore(score: number) {
  return `${Number(score.toFixed(4))}%`;
}

function summary(
  report: TemplateReportGenerator,
  label: string,
  config: Record<string, any>,
  failed: boolean,
) {
  const lines = ["", `## Diff ${label}`, ""];
  if (report.totalNumLines()) {
    lines.push(
      `| File | ${label} | ${label === "Coverage" ? "Missing lines" : "Violation lines"} |`,
      "| --- | ---: | --- |",
    );
    for (const file of report.srcPaths()) {
      const name = file
        .replace(/[|`&<>[\]*_]/g, (char) => `&#${char.charCodeAt(0)};`)
        .replace(/[\r\n]/g, " ");
      const missing = TemplateReportGenerator.combineAdjacentLines(report.violationLines(file));
      lines.push(
        `| ${name} | ${displayScore(report.percentCovered(file)!)} | ${missing.join(", ")} |`,
      );
    }
    lines.push("", `**${label}: ${displayScore(report.rawPercentCovered())}**`);
  } else {
    lines.push(
      report.numChangedLines()
        ? "No measured lines matched the diff."
        : "No changed lines to check.",
    );
  }
  lines.push(
    "",
    `Required: ${config.failUnder}% overall, ${config.failUnderFile}% per file. **${failed ? "Failed" : "Passed"}**`,
    "",
  );
  return lines.join("\n");
}

function writeReport(file: string, content: string) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
}

export function runReports(
  tool: Tool,
  source: BaseViolationReporter,
  diff: GitDiffReporter,
  config: Record<string, any>,
) {
  const coverage = tool === Tool.DIFF_COVER;
  const label = coverage ? "Coverage" : "Quality";
  const {
    totalPercentFloat: float,
    htmlReport,
    jsonReport,
    markdownReport,
    externalCssFile,
    quiet,
  } = config;
  const report = coverage
    ? new StringReportGenerator(source, diff, config.showUncovered, float)
    : new StringQualityReportGenerator(source, diff, float);
  const failures: string[] = [];
  if (config.debug && !quiet) debugReport(diff, report, config);
  const percent = report.rawPercentCovered();
  if (percent < config.failUnder) {
    failures.push(
      `${label} (${displayScore(percent)}) is below the threshold (${config.failUnder}%)`,
    );
  }
  if (config.failUnderFile) {
    for (const file of report.srcPaths()) {
      const score = report.percentCovered(file)!;
      if (score < config.failUnderFile)
        failures.push(
          `${file}: ${label} (${displayScore(score)}) is below the file threshold (${config.failUnderFile}%)`,
        );
    }
  }
  if (coverage && !report.totalNumLines() && report.numChangedLines()) {
    const message = "No coverage data matched the changed lines. Check report paths with --debug.";
    if (config.failOnNoCoverage) failures.push(message);
    else if (!quiet) console.warn(`Warning: ${message}`);
  }

  // Each renderer already builds a complete string. Finish all file writes before returning a failed gate.
  if (htmlReport) {
    const Html = coverage ? HtmlReportGenerator : HtmlQualityReportGenerator;
    const cssUrl = externalCssFile
      ? path.relative(path.dirname(htmlReport), externalCssFile).replace(/\\/g, "/")
      : null;
    const html = new Html(source, diff, cssUrl, float);
    html.quiet = quiet;
    writeReport(htmlReport, html.render());
    if (externalCssFile) writeReport(externalCssFile, html.renderCss());
  }
  if (markdownReport) {
    const Markdown = coverage ? MarkdownReportGenerator : MarkdownQualityReportGenerator;
    const markdown = new Markdown(source, diff, float);
    markdown.quiet = quiet;
    writeReport(markdownReport, markdown.render());
  }
  if (coverage && config.githubAnnotationsReport) {
    const annotations = new GitHubAnnotationReportGenerator(
      source,
      diff,
      config.annotationsType,
      float,
    );
    writeReport(config.githubAnnotationsReport, annotations.render());
  }
  if (jsonReport) {
    const json = new JsonReportGenerator(source, diff, float).render();
    if (jsonReport === "-") process.stdout.write(json + "\n");
    else writeReport(jsonReport, json);
  }
  if (config.githubSummary) {
    const target = process.env.GITHUB_STEP_SUMMARY;
    if (!target) throw new Error("--github-summary requires GITHUB_STEP_SUMMARY");
    appendFileSync(target, summary(report, label, config, failures.length > 0));
  }
  if (!quiet && jsonReport !== "-" && (coverage || !(jsonReport || htmlReport || markdownReport))) {
    report.generateReport(process.stdout);
  }
  for (const failure of failures) console.error(`Failure: ${failure}`);
  if (failures.length) process.exitCode = 1;
}
