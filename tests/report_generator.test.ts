import { expect, test, describe } from "bun:test";
import {
  GitHubAnnotationReportGenerator,
  HtmlQualityReportGenerator,
  StringReportGenerator,
} from "../src/report_generator";
import { BaseViolationReporter, Violation } from "../src/violations_reporter";
import { BaseDiffReporter } from "../src/diff_reporter";

class MockViolationReporter extends BaseViolationReporter {
  constructor() {
    super("mock");
  }
  violations(srcPath: string): Violation[] {
    if (srcPath === "file1.ts") {
      return [new Violation(10, "error"), new Violation(20, "warning")];
    }
    return [];
  }
  override measuredLines(srcPath: string): number[] | null {
    if (srcPath === "file1.ts") {
      return [5, 10, 15, 20, 25];
    }
    return null;
  }
}

class MockDiffReporter extends BaseDiffReporter {
  constructor() {
    super("mock");
  }
  srcPathsChanged(): string[] {
    return ["file1.ts"];
  }
  linesChanged(srcPath: string): number[] {
    if (srcPath === "file1.ts") {
      return [10, 20, 30];
    }
    return [];
  }
}

class AdjacentViolationReporter extends BaseViolationReporter {
  constructor() {
    super("mock");
  }
  violations(srcPath: string): Violation[] {
    if (srcPath === "file1.ts") {
      return [new Violation(10, "error"), new Violation(11, "error"), new Violation(13, "warning")];
    }
    return [];
  }
  override measuredLines(srcPath: string): number[] | null {
    if (srcPath === "file1.ts") {
      return [10, 11, 13];
    }
    return null;
  }
}

class AdjacentDiffReporter extends BaseDiffReporter {
  constructor() {
    super("mock");
  }
  srcPathsChanged(): string[] {
    return ["file1.ts"];
  }
  linesChanged(srcPath: string): number[] {
    if (srcPath === "file1.ts") {
      return [10, 11, 13];
    }
    return [];
  }
}

describe("ReportGenerator", () => {
  test("StringReportGenerator", () => {
    const violations = new MockViolationReporter();
    const diff = new MockDiffReporter();
    const generator = new StringReportGenerator(violations, diff);

    let output = "";
    const stream = {
      write: (chunk: string) => (output += chunk),
    } as any;

    generator.generateReport(stream);

    expect(output).toContain("Diff Coverage");
    expect(output).toContain("file1.ts");
    // Measured in diff: 10, 20 (30 is not measured)
    // Violations in diff: 10, 20
    // Coverage: 0%
    expect(output).toContain("0%");
    expect(output).toContain("Missing lines 10,20");
  });

  test("HtmlQualityReportGenerator links external CSS", () => {
    const generator = new HtmlQualityReportGenerator(
      new MockViolationReporter(),
      new MockDiffReporter(),
      "diff-cover.css",
    );
    expect(generator.render()).toContain('<link rel="stylesheet" href="diff-cover.css" />');
  });

  test("GitHubAnnotationReportGenerator combines adjacent lines", () => {
    const violations = new AdjacentViolationReporter();
    const diff = new AdjacentDiffReporter();
    const generator = new GitHubAnnotationReportGenerator(violations, diff, "error");

    let output = "";
    const stream = {
      write: (chunk: string) => (output += chunk),
    } as any;

    generator.generateReport(stream);

    expect(output).toContain(
      "::error file=file1.ts,line=10,endLine=11,title=Missing Coverage::Line 10-11 missing coverage",
    );
    expect(output).toContain(
      "::error file=file1.ts,line=13,title=Missing Coverage::Line 13 missing coverage",
    );
  });
});
