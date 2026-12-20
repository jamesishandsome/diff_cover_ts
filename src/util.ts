import path from "path";

export function toUnixPath(p: string): string {
  // Normalize the path and replace backslashes with forward slashes
  // normalize() handles .. and . parts, but we want to force forward slashes
  // even on Windows for consistency with the Python implementation
  const normalized = path.normalize(p);
  return normalized.replace(/\\/g, "/");
}

export function toUnixPaths(paths: string[]): string[] {
  return paths.map(toUnixPath);
}

const gitEscapes: Record<string, string> = {
  a: "\x07",
  b: "\b",
  f: "\f",
  n: "\n",
  r: "\r",
  t: "\t",
  v: "\v",
};

export function toUnescapedFilename(filename: string): string {
  if (!(filename.startsWith('"') && filename.endsWith('"'))) {
    return filename;
  }

  return filename
    .slice(1, -1)
    .replace(/(?:\\[0-3][0-7]{2})+|\\(.)/g, (escape, char: string | undefined) => {
      if (char !== undefined) return gitEscapes[char] ?? char;

      // Git quotes individual bytes, so decode each run together as UTF-8.
      const bytes = escape
        .slice(1)
        .split("\\")
        .map((octal) => parseInt(octal, 8));
      return Buffer.from(bytes).toString("utf8");
    });
}
