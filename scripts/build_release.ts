import { $ } from "bun";
import { mkdir } from "node:fs/promises";

export const TARGETS = [
  "bun-linux-x64",
  "bun-linux-arm64",
  "bun-windows-x64",
  "bun-darwin-x64",
  "bun-darwin-arm64",
];

export const TOOLS = [
  { name: "diff-cover", entry: "src/diff_cover_tool.ts" },
  { name: "diff-quality", entry: "src/diff_quality_tool.ts" },
];

export type ReleaseTool = (typeof TOOLS)[number];

export interface BuildReleaseOptions {
  outDir?: string;
  targets?: string[];
  tools?: ReleaseTool[];
  build?: (tool: ReleaseTool, target: string, outfile: string) => Promise<void>;
  logger?: Pick<Console, "log" | "error">;
}

function targetsFromEnv(): string[] | null {
  const value = process.env.BINARY_TARGETS;
  if (!value) {
    return null;
  }

  const targets = value
    .split(/[,\s]+/)
    .map((target) => target.trim())
    .filter((target) => target.length > 0);

  return targets.length > 0 ? targets : null;
}

async function buildWithBun(tool: ReleaseTool, target: string, outfile: string): Promise<void> {
  await $`bun build --compile --target ${target} --outfile ${outfile} ${tool.entry}`;
}

export async function buildRelease(options: BuildReleaseOptions = {}): Promise<void> {
  const outDir = options.outDir ?? "release";
  const targets = options.targets ?? targetsFromEnv() ?? TARGETS;
  const tools = options.tools ?? TOOLS;
  const build = options.build ?? buildWithBun;
  const logger = options.logger ?? console;
  const failures: string[] = [];

  await mkdir(outDir, { recursive: true });

  for (const tool of tools) {
    for (const target of targets) {
      const ext = target.includes("windows") ? ".exe" : "";
      const outfile = `${outDir}/${tool.name}-${target}${ext}`;
      const artifact = `${tool.name}-${target}`;

      logger.log(`Building ${artifact}...`);

      try {
        await build(tool, target, outfile);
      } catch (e) {
        failures.push(artifact);
        logger.error(`Failed to build ${artifact}:`, e);
      }
    }
  }

  if (failures.length > 0) {
    throw new Error(`Failed to build ${failures.length} artifact(s): ${failures.join(", ")}`);
  }

  logger.log(`Build complete! Artifacts are in ${outDir}/`);
}

if (import.meta.main) {
  buildRelease().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
