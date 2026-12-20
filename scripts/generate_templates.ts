import { $ } from "bun";
import fs from "fs";
import path from "path";

const TEMPLATES_DIR = path.join(process.cwd(), "templates");
const OUTPUT_FILE = path.join(process.cwd(), "src", "generated_templates.ts");

function toSingleQuotedString(value: string): string {
  return `'${value
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "\\'")
    .replace(/\r/g, "\\r")
    .replace(/\n/g, "\\n")
    .replace(/\t/g, "\\t")}'`;
}

async function generateTemplates() {
  if (!fs.existsSync(TEMPLATES_DIR)) {
    console.error(`Templates directory not found: ${TEMPLATES_DIR}`);
    process.exit(1);
  }

  const files = fs.readdirSync(TEMPLATES_DIR).sort((a, b) => a.localeCompare(b));
  const templates: Record<string, string> = {};

  for (const file of files) {
    const filePath = path.join(TEMPLATES_DIR, file);
    if (fs.statSync(filePath).isFile()) {
      const content = fs.readFileSync(filePath, "utf-8").replace(/\r\n/g, "\n");
      templates[file] = content;
    }
  }

  const entries = Object.entries(templates)
    .map(([name, content]) => `  ${JSON.stringify(name)}:\n    ${toSingleQuotedString(content)},`)
    .join("\n");

  const fileContent = `// This file is auto-generated. Do not edit manually.\nexport const TEMPLATES: Record<string, string> = {\n${entries}\n};\n`;

  fs.writeFileSync(OUTPUT_FILE, fileContent, "utf-8");
  await $`oxfmt --write ${OUTPUT_FILE}`.quiet();
  console.log(`Generated templates bundle at ${OUTPUT_FILE}`);
}

await generateTemplates();
