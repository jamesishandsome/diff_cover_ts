import { afterEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const repoRoot = process.cwd();
const bun = process.execPath;
const tempDirs: string[] = [];

function toUnixPath(value: string): string {
  return value.replace(/\\/g, "/");
}

function makeFixture() {
  const dir = mkdtempSync(path.join(repoRoot, ".tmp-cli-"));
  tempDirs.push(dir);

  const sourcePath = path.join(dir, "file.ts");
  const sourceRelPath = toUnixPath(path.relative(repoRoot, sourcePath));
  const diffPath = path.join(dir, "change.diff");
  const coveragePath = path.join(dir, "lcov.info");
  const qualityPath = path.join(dir, "eslint.txt");

  writeFileSync(
    sourcePath,
    ["const covered = 1;", "const uncovered = 2;", "const existing = 3;"].join("\n"),
  );
  writeFileSync(
    diffPath,
    [
      `diff --git a/${sourceRelPath} b/${sourceRelPath}`,
      `--- a/${sourceRelPath}`,
      `+++ b/${sourceRelPath}`,
      "@@ -1,2 +1,3 @@",
      " const covered = 1;",
      "+const uncovered = 2;",
      " const existing = 3;",
      "",
    ].join("\n"),
  );
  writeFileSync(
    coveragePath,
    [`TN:`, `SF:${sourceRelPath}`, "DA:1,1", "DA:2,0", "DA:3,1", "end_of_record", ""].join("\n"),
  );
  writeFileSync(qualityPath, `${sourceRelPath}: line 2, col 1, Unexpected uncovered line\n`);

  return { dir, sourceRelPath, diffPath, coveragePath, qualityPath };
}

function makeQuotedPathFixture() {
  const dir = mkdtempSync(path.join(repoRoot, ".tmp-cli-"));
  tempDirs.push(dir);
  const prefix = toUnixPath(path.relative(repoRoot, dir));
  const ascii = `${prefix}/ascii.js`;
  const unicode = `${prefix}/\u00fcn\u00ef.js`;
  const quoted = String.raw`${prefix}/\303\274n\303\257.js`;
  const diffPath = path.join(dir, "change.diff");
  const hunk = "@@ -2 +2 @@\n-b\n+changed\n";
  writeFileSync(ascii, "a\nchanged\n");
  writeFileSync(unicode, "a\nchanged\n");
  writeFileSync(
    diffPath,
    `diff --git a/${ascii} b/${ascii}\n${hunk}` + `diff --git "a/${quoted}" "b/${quoted}"\n${hunk}`,
  );
  return { dir, ascii, unicode, diffPath };
}

function runCli(script: string, args: string[], env: Record<string, string> = {}) {
  // The command runner unit tests mock node:child_process in the same Bun process.
  const result = Bun.spawnSync([bun, path.join(repoRoot, script), ...args], {
    cwd: repoRoot,
    env: { ...process.env, ...env },
    stdout: "pipe",
    stderr: "pipe",
  });
  return {
    status: result.exitCode,
    stdout: result.stdout.toString(),
    stderr: result.stderr.toString(),
  };
}

afterEach(() => {
  while (tempDirs.length > 0) {
    rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe("CLI release contracts", () => {
  test.each(["cover", "quality"])("diff-%s writes all reports even on failure", async (tool) => {
    const f = makeFixture();
    const out = path.join(f.dir, "nested", "report");
    const summary = path.join(f.dir, "summary.md");
    writeFileSync(summary, "Existing step\n");
    const result = runCli(
      `src/diff_${tool}_tool.ts`,
      [
        tool === "cover" ? f.coveragePath : f.qualityPath,
        "--diff-file",
        f.diffPath,
        "--fail-under",
        "80.5",
        "--quiet",
        "--github-summary",
        "--format",
        `html:${out}.html,json:${out}.json`,
        "--markdown-report",
        `${out}.md`,
        "--external-css-file",
        `${out}.css`,
        ...(tool === "cover" ? ["--github-annotations-report", `${out}.txt`] : []),
      ],
      { GITHUB_STEP_SUMMARY: summary },
    );
    expect(result.status).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain("threshold (80.5%)");
    expect((await Bun.file(`${out}.json`).json()).total_num_violations).toBe(1);
    expect(await Bun.file(`${out}.md`).text()).toContain(
      tool === "cover" ? "Missing lines 2" : "Unexpected uncovered line",
    );
    expect(await Bun.file(`${out}.html`).text()).toContain('href="report.css"');
    expect(Bun.file(`${out}.css`).size).toBeGreaterThan(0);
    if (tool === "cover") expect(await Bun.file(`${out}.txt`).text()).toContain("::warning");
    const text = await Bun.file(summary).text();
    expect(text).toStartWith("Existing step\n");
    expect(text).toContain(f.sourceRelPath);
    expect(text).toContain("**Failed**");
  });

  test.each(["cover", "quality"])(
    "diff-%s enforces file scores and keeps stdout JSON clean",
    (tool) => {
      const { dir, ascii, unicode, diffPath } = makeQuotedPathFixture();
      const file = path.join(dir, "input.txt");
      writeFileSync(
        file,
        tool === "cover"
          ? `SF:${ascii}\nDA:2,1\nend_of_record\nSF:${unicode}\nDA:2,0\nend_of_record\n`
          : `${unicode}: line 2, col 1, Error\n`,
      );
      const result = runCli(`src/diff_${tool}_tool.ts`, [
        file,
        "--diff-file",
        diffPath,
        "--json-report",
        "-",
        "--debug",
        "--fail-under",
        "50",
        "--fail-under-file",
        "1",
      ]);
      expect(result.status).toBe(1);
      expect(JSON.parse(result.stdout).total_percent_covered).toBe(50);
      expect(result.stderr).toContain("[debug] Matched files: 2");
      expect(result.stderr).toContain(`Failure: ${unicode}`);
      expect(result.stderr).not.toContain(`Failure: ${ascii}`);
    },
  );

  test("strict mode distinguishes unmatched coverage from an empty diff", () => {
    const f = makeFixture();
    writeFileSync(f.coveragePath, "SF:other.ts\nDA:2,1\nend_of_record\n");
    const args = [f.coveragePath, "--diff-file", f.diffPath];
    const normal = runCli("src/diff_cover_tool.ts", [...args, "--debug"]);
    expect(normal.status).toBe(0);
    expect(normal.stdout).toContain("No lines with coverage information");
    expect(normal.stdout).not.toContain("Coverage: 100%");
    expect(normal.stderr).toContain("Warning: No coverage data");
    expect(normal.stderr).toContain(f.sourceRelPath);
    const strict = runCli("src/diff_cover_tool.ts", [...args, "--fail-on-no-coverage", "--quiet"]);
    expect(strict.status).toBe(1);
    expect(strict.stderr).toContain("Failure: No coverage data");
    expect(strict.stdout).toBe("");
    writeFileSync(f.diffPath, "");
    const empty = runCli("src/diff_cover_tool.ts", [...args, "--fail-on-no-coverage", "--quiet"]);
    expect(empty.status).toBe(0);
    expect(empty.stderr).toBe("");
    expect(empty.stdout).toBe("");
  }, 15000);

  test("CLI options override TOML without Commander defaults masking it", async () => {
    const f = makeFixture();
    const config = path.join(f.dir, "test.toml");
    const annotations = path.join(f.dir, "annotations.txt");
    writeFileSync(
      config,
      `[tool.diff_cover]\ncompare_branch = 'develop'\ndiff_range_notation = '..'\nannotations_type = 'notice'\nfail_under = 100\njson_report = '${path.join(f.dir, "ignored.json")}'\n`,
    );
    const result = runCli("src/diff_cover_tool.ts", [
      f.coveragePath,
      "--diff-file",
      f.diffPath,
      "-c",
      config,
      "--fail-under",
      "0",
      "--format",
      "json:-",
      "--github-annotations-report",
      annotations,
    ]);
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout).diff_name).toContain("develop");
    expect(await Bun.file(annotations).text()).toContain("::notice");
  });

  test.each([
    ["--fail-under", "abc"],
    ["--fail-under", "10x"],
    ["--fail-under-file", "101"],
    ["--fail-under", "-1"],
    ["--format", "bogus:out"],
    ["--format", "json:"],
  ])("rejects %s %s", (option, value) => {
    const result = runCli("src/diff_cover_tool.ts", [option, value]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(option);
  });

  test("summary requires a GitHub step summary path", () => {
    const f = makeFixture();
    const result = runCli(
      "src/diff_cover_tool.ts",
      [f.coveragePath, "--diff-file", f.diffPath, "--github-summary"],
      { GITHUB_STEP_SUMMARY: "" },
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("GITHUB_STEP_SUMMARY");
  });

  test("an invalid second report cannot pass as full coverage", () => {
    const f = makeFixture();
    const result = runCli("src/diff_cover_tool.ts", [
      f.coveragePath,
      f.sourceRelPath,
      "--diff-file",
      f.diffPath,
    ]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("Invalid LCOV");
  });

  test("TOML thresholds are validated and excluded files do not trigger strict mode", () => {
    const f = makeFixture();
    const config = path.join(f.dir, "config.toml");
    const args = [f.coveragePath, "--diff-file", f.diffPath, "-c", config];
    writeFileSync(config, "[tool.diff_cover]\nfail_under_file = nan\n");
    const invalid = runCli("src/diff_cover_tool.ts", args);
    expect(invalid.status).toBe(1);
    expect(invalid.stderr).toContain("--fail-under-file");
    writeFileSync(
      config,
      `[tool.diff_cover]\nexclude = ['${path.basename(f.dir)}/**']\nfail_on_no_coverage = true\ndebug = true\n`,
    );
    const excluded = runCli("src/diff_cover_tool.ts", args);
    expect(excluded.status).toBe(0);
    expect(excluded.stderr).toContain("Excluded files: 1");
  }, 10000);

  test("empty filters keep all lines and gates use the unrounded score", async () => {
    const f = makeFixture();
    const config = path.join(f.dir, "config.toml");
    const summary = path.join(f.dir, "summary.md");
    writeFileSync(
      config,
      "[tool.diff_cover]\ninclude = []\nexclude = []\nfail_under = 66.6\nfail_under_file = 66.6\n",
    );
    writeFileSync(
      f.diffPath,
      `diff --git a/${f.sourceRelPath} b/${f.sourceRelPath}\n@@ -0,0 +1,3 @@\n+first\n+second\n+third\n`,
    );
    const args = [f.coveragePath, "--diff-file", f.diffPath, "-c", config];
    const pass = runCli("src/diff_cover_tool.ts", [...args, "--github-summary"], {
      GITHUB_STEP_SUMMARY: summary,
    });
    expect(pass.status).toBe(0);
    expect(pass.stdout).toContain("Coverage: 66%");
    expect(await Bun.file(summary).text()).toContain("**Passed**");
    const fail = runCli("src/diff_cover_tool.ts", [
      ...args,
      "--total-percent-float",
      "--fail-under",
      "66.67",
    ]);
    expect(fail.status).toBe(1);
    expect(fail.stderr).toContain("threshold (66.67%)");
  }, 10000);

  test("diff-cover counts Git-quoted UTF-8 paths toward --fail-under (#11)", () => {
    const { dir, ascii, unicode, diffPath } = makeQuotedPathFixture();
    const coveragePath = path.join(dir, "lcov.info");
    writeFileSync(
      coveragePath,
      `SF:${ascii}\nDA:2,1\nend_of_record\nSF:${unicode}\nDA:2,0\nend_of_record\n`,
    );
    const result = runCli("src/diff_cover_tool.ts", [
      coveragePath,
      "--diff-file",
      diffPath,
      "--fail-under",
      "100",
    ]);

    expect(result.stdout).toContain(`${unicode} (0%): Missing lines 2`);
    expect(result.stdout).toContain("Total:   2 lines");
    expect(result.stdout).toContain("Missing: 1 line");
    expect(result.stdout).toContain("Coverage: 50%");
    expect(result.status).toBe(1);
  });

  test("diff-quality matches ESLint violations to Git-quoted UTF-8 paths", () => {
    const { dir, unicode, diffPath } = makeQuotedPathFixture();
    const report = path.join(dir, "eslint.txt");
    writeFileSync(report, `${unicode}: line 2, col 1, Unexpected change\n`);
    const result = runCli("src/diff_quality_tool.ts", [
      report,
      "--diff-file",
      diffPath,
      "--fail-under",
      "100",
    ]);

    expect(result.stdout).toContain(`${unicode}:2: Unexpected change`);
    expect(result.status).toBe(1);
  });

  test.each([
    ["src/diff_cover_tool.ts", "diff-cover"],
    ["src/diff_quality_tool.ts", "diff-quality"],
  ])("%s --version matches package.json", async (script) => {
    const packageJson = await Bun.file(path.join(repoRoot, "package.json")).json();

    const result = runCli(script, ["--version"]);

    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe(packageJson.version);
  });

  test("diff-cover writes html, json, markdown, and GitHub annotation reports", async () => {
    const fixture = makeFixture();
    const htmlPath = path.join(fixture.dir, "coverage.html");
    const jsonPath = path.join(fixture.dir, "coverage.json");
    const markdownPath = path.join(fixture.dir, "coverage.md");
    const annotationsPath = path.join(fixture.dir, "annotations.txt");

    const result = runCli("src/diff_cover_tool.ts", [
      fixture.coveragePath,
      "--diff-file",
      fixture.diffPath,
      "--html-report",
      htmlPath,
      "--json-report",
      jsonPath,
      "--markdown-report",
      markdownPath,
      "--github-annotations-report",
      annotationsPath,
      "--annotations-type",
      "error",
    ]);

    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
    expect(await Bun.file(htmlPath).exists()).toBe(true);
    expect(await Bun.file(jsonPath).exists()).toBe(true);
    expect(await Bun.file(markdownPath).exists()).toBe(true);
    expect(await Bun.file(annotationsPath).exists()).toBe(true);
    expect(await Bun.file(markdownPath).text()).toContain("Missing lines 2");
    expect((await Bun.file(jsonPath).json()).total_num_violations).toBe(1);
    expect(await Bun.file(annotationsPath).text()).toContain(
      `::error file=${fixture.sourceRelPath},line=2,title=Missing Coverage::Line 2 missing coverage`,
    );
  });

  test("diff-cover keeps legacy --format output while alias flags take precedence", async () => {
    const fixture = makeFixture();
    const legacyHtmlPath = path.join(fixture.dir, "legacy.html");
    const aliasHtmlPath = path.join(fixture.dir, "alias.html");
    const legacyJsonPath = path.join(fixture.dir, "legacy.json");
    const aliasJsonPath = path.join(fixture.dir, "alias.json");

    const result = runCli("src/diff_cover_tool.ts", [
      fixture.coveragePath,
      "--diff-file",
      fixture.diffPath,
      "--format",
      `html:${legacyHtmlPath},json:${legacyJsonPath}`,
      "--html-report",
      aliasHtmlPath,
      "--json-report",
      aliasJsonPath,
    ]);

    expect(result.status).toBe(0);
    expect(await Bun.file(aliasHtmlPath).exists()).toBe(true);
    expect(await Bun.file(aliasJsonPath).exists()).toBe(true);
    expect(await Bun.file(legacyHtmlPath).exists()).toBe(false);
    expect(await Bun.file(legacyJsonPath).exists()).toBe(false);
  });

  test("diff-quality writes markdown report", async () => {
    const fixture = makeFixture();
    const markdownPath = path.join(fixture.dir, "quality.md");

    const result = runCli("src/diff_quality_tool.ts", [
      fixture.qualityPath,
      "--diff-file",
      fixture.diffPath,
      "--violations",
      "eslint",
      "--markdown-report",
      markdownPath,
    ]);

    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
    expect(await Bun.file(markdownPath).text()).toContain("Unexpected uncovered line");
  });
});
