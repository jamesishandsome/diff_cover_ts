import { describe, it, expect } from "bun:test";
import { toUnixPath, toUnixPaths, toUnescapedFilename } from "../src/util";

describe("util", () => {
  it("toUnixPath should convert backslashes to forward slashes", () => {
    expect(toUnixPath("path\\to\\file")).toBe("path/to/file");
  });

  it("toUnixPath should handle mixed slashes", () => {
    expect(toUnixPath("path/to\\file")).toBe("path/to/file");
  });

  it("toUnixPaths should convert array of paths", () => {
    expect(toUnixPaths(["a\\b", "c\\d"])).toEqual(["a/b", "c/d"]);
  });

  it("toUnescapedFilename should remove quotes", () => {
    expect(toUnescapedFilename('"file.ts"')).toBe("file.ts");
  });

  it("toUnescapedFilename should keep unquoted filenames", () => {
    expect(toUnescapedFilename("file.ts")).toBe("file.ts");
  });

  it("toUnescapedFilename should unescape characters", () => {
    // "a\"b\\c" -> a"b\c
    expect(toUnescapedFilename('"a\\"b\\\\c"')).toBe('a"b\\c');
  });

  it("toUnescapedFilename should unescape common escapes", () => {
    expect(toUnescapedFilename('"\\n\\t"')).toBe("\n\t");
  });

  it("decodes consecutive Git octal bytes as UTF-8, including mixed escapes", () => {
    expect(toUnescapedFilename(String.raw`"\346\265\213\350\257\225/\303\274n\303\257\".js"`)).toBe(
      '\u6d4b\u8bd5/\u00fcn\u00ef".js',
    );
  });

  it("does not decode literal octal-looking text", () => {
    expect(toUnescapedFilename(String.raw`"\\303\\274.js"`)).toBe(String.raw`\303\274.js`);
    expect(toUnescapedFilename(String.raw`\303\274.js`)).toBe(String.raw`\303\274.js`);
  });
});
