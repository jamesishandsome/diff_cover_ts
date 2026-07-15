import fs from "node:fs";
import path from "node:path";

const PACKAGE_FILE = path.join(process.cwd(), "package.json");
const OUTPUT_FILE = path.join(process.cwd(), "src", "generated_version.ts");

function generateVersion() {
  const packageJson = JSON.parse(fs.readFileSync(PACKAGE_FILE, "utf-8"));
  const version = String(packageJson.version);

  fs.writeFileSync(
    OUTPUT_FILE,
    `// This file is auto-generated. Do not edit manually.\nexport const VERSION = ${JSON.stringify(version)};\n`,
    "utf-8",
  );
  console.log(`Generated version module at ${OUTPUT_FILE}`);
}

generateVersion();
