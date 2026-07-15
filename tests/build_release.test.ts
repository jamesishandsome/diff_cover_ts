import { describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildRelease } from "../scripts/build_release";

describe("build_release", () => {
  test("uses BINARY_TARGETS environment override when explicit targets are absent", async () => {
    const outDir = mkdtempSync(path.join(tmpdir(), "diff-cover-release-"));
    const originalTargets = process.env.BINARY_TARGETS;
    const seenTargets: string[] = [];

    try {
      process.env.BINARY_TARGETS = "bun-windows-x64,bun-linux-x64";

      await buildRelease({
        outDir,
        tools: [{ name: "diff-cover", entry: "src/diff_cover_tool.ts" }],
        build: async (_tool, target) => {
          seenTargets.push(target);
        },
        logger: {
          log: () => {},
          error: () => {},
        },
      });

      expect(seenTargets).toEqual(["bun-windows-x64", "bun-linux-x64"]);
    } finally {
      if (originalTargets === undefined) {
        delete process.env.BINARY_TARGETS;
      } else {
        process.env.BINARY_TARGETS = originalTargets;
      }
      rmSync(outDir, { recursive: true, force: true });
    }
  });

  test("fails the release when any target build fails", async () => {
    const outDir = mkdtempSync(path.join(tmpdir(), "diff-cover-release-"));

    try {
      let error: unknown;

      try {
        await buildRelease({
          outDir,
          targets: ["bun-linux-x64", "bun-windows-x64"],
          tools: [{ name: "diff-cover", entry: "src/diff_cover_tool.ts" }],
          build: async (_tool, target) => {
            if (target === "bun-windows-x64") {
              throw new Error("cross compile failed");
            }
          },
          logger: {
            log: () => {},
            error: () => {},
          },
        });
      } catch (e) {
        error = e;
      }

      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toContain("diff-cover-bun-windows-x64");
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  });
});
