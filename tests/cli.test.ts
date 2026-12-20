import { afterEach, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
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

function runCli(script: string, args: string[]) {
  return spawnSync(bun, [path.join(repoRoot, script), ...args], {
    cwd: repoRoot,
    encoding: "utf-8",
  });
}

afterEach(() => {
  while (tempDirs.length > 0) {
    rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe("CLI release contracts", () => {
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
