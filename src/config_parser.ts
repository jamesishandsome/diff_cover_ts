import * as fs from "fs";
import * as toml from "@iarna/toml";
import { Command } from "commander";

export enum Tool {
  DIFF_COVER = "diff_cover",
  DIFF_QUALITY = "diff_quality",
}

export class ParserError extends Error {}

abstract class ConfigParser {
  protected fileName: string;
  protected tool: Tool;

  constructor(fileName: string, tool: Tool) {
    this.fileName = fileName;
    this.tool = tool;
  }

  abstract parse(): Record<string, any> | null;
}

class TOMLParser extends ConfigParser {
  private section: string;

  constructor(fileName: string, tool: Tool) {
    super(fileName, tool);
    this.section = tool === Tool.DIFF_COVER ? "diff_cover" : "diff_quality";
  }

  parse(): Record<string, any> | null {
    if (!this.fileName.endsWith(".toml")) {
      return null;
    }

    try {
      const content = fs.readFileSync(this.fileName, "utf-8");
      const config = toml.parse(content);
      const toolConfig = (config as any).tool?.[this.section];

      if (!toolConfig) {
        // It's acceptable to have a toml file without the section?
        // Python code raises error if section missing?
        // "No 'tool.diff_cover' configuration available"
        throw new ParserError(`No 'tool.${this.section}' configuration available`);
      }
      return toolConfig;
    } catch (e: any) {
      if (e instanceof ParserError) throw e;
      // If file doesn't exist, Python open() would fail.
      // We assume file exists if passed to constructor?
      // In _parse_config_file, we iterate parsers.
      throw new ParserError(`Error parsing TOML: ${e.message}`);
    }
  }
}

const PARSERS = [TOMLParser];

function parseConfigFile(fileName: string, tool: Tool): Record<string, any> {
  for (const ParserClass of PARSERS) {
    const parser = new ParserClass(fileName, tool);
    // Check if parser can handle
    // TOMLParser checks extension in parse()
    // But constructor doesn't check.
    // We should probably check extension before creating parser or catch error?
    // Python code: parser.parse() returns None if cannot handle.
    const config = parser.parse();
    if (config) {
      return config;
    }
  }
  throw new ParserError(`No config parser could handle ${fileName}`);
}

function normalizePatterns(patterns: any): string[] | null {
  if (patterns === null || patterns === undefined) return null;
  if (typeof patterns === "string") return [patterns];
  if (Array.isArray(patterns)) return patterns;
  return null;
}

function toCamelCase(str: string): string {
  return str.replace(/_([a-z])/g, (g) => g[1]!.toUpperCase());
}

function snakeToCamelKeys(obj: Record<string, any>): Record<string, any> {
  const newObj: Record<string, any> = {};
  for (const key of Object.keys(obj)) {
    newObj[toCamelCase(key)] = obj[key];
  }
  return newObj;
}

const formatKeys: Record<string, string> = {
  html: "htmlReport",
  json: "jsonReport",
  markdown: "markdownReport",
  githubAnnotations: "githubAnnotationsReport",
  "github-annotations": "githubAnnotationsReport",
};

function expandFormats(options: Record<string, any>, tool: Tool) {
  const formats: Record<string, string> = {};
  const values = Array.isArray(options.format) ? options.format : [options.format];
  for (const value of values) {
    if (value === undefined) continue;
    if (typeof value !== "string" && typeof value !== "object")
      throw new ParserError("Invalid --format");
    const entries =
      typeof value === "string"
        ? value.split(",").map((item) => {
            const colon = item.indexOf(":");
            if (colon < 1) throw new ParserError(`Invalid --format entry: ${item}`);
            return [item.slice(0, colon), item.slice(colon + 1)] as const;
          })
        : Object.entries(value);
    for (const [name, file] of entries) {
      const key = Object.hasOwn(formatKeys, name) ? formatKeys[name] : undefined;
      if (!key || (key === "githubAnnotationsReport" && tool !== Tool.DIFF_COVER)) {
        throw new ParserError(`Unsupported --format: ${name}`);
      }
      if (typeof file !== "string" || !file.trim())
        throw new ParserError(`Missing --format path for ${name}`);
      formats[key] = file;
    }
  }
  return { ...formats, ...options };
}

function score(value: unknown, option: string): number {
  const number =
    typeof value === "string" && /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(value) ? Number(value) : value;
  if (typeof number !== "number" || !Number.isFinite(number) || number < 0 || number > 100) {
    throw new ParserError(`${option} must be a number between 0 and 100`);
  }
  return number;
}

export function getConfig(
  program: Command,
  argv: string[],
  defaults: Record<string, any>,
  tool: Tool,
): Record<string, any> {
  program.parse(argv);
  const cli: Record<string, any> = {};
  const config = { ...defaults };
  for (const [key, value] of Object.entries(program.opts())) {
    if (program.getOptionValueSource(key) === "default") config[key] = value;
    else cli[key] = value;
  }
  const file = cli.configFile ? snakeToCamelKeys(parseConfigFile(cli.configFile, tool)) : {};
  // Resolve aliases within each layer so a CLI --format also overrides a TOML alias.
  Object.assign(config, expandFormats(file, tool), expandFormats(cli, tool));
  config.failUnder = score(config.failUnder ?? 0, "--fail-under");
  config.failUnderFile = score(config.failUnderFile ?? 0, "--fail-under-file");
  if (config.annotationsType && !["notice", "warning", "error"].includes(config.annotationsType)) {
    throw new ParserError("Invalid --annotations-type");
  }
  if (config.diffRangeNotation && !["..", "..."].includes(config.diffRangeNotation)) {
    throw new ParserError("Invalid --diff-range-notation");
  }
  if (config.exclude) config.exclude = normalizePatterns(config.exclude);
  if (config.include) config.include = normalizePatterns(config.include);
  return config;
}
