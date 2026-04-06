import { constants } from "node:fs";
import { access, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import {
  convertPdfToMarkdown,
  type ConversionDiagnostic,
  type Option,
} from "../src/index.ts";

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

async function resolveInputPath(inputArg: string): Promise<string> {
  if (path.isAbsolute(inputArg)) {
    return inputArg;
  }

  let cursor = process.cwd();

  while (true) {
    const candidate = path.resolve(cursor, inputArg);
    if (await fileExists(candidate)) {
      return candidate;
    }

    const parent = path.dirname(cursor);
    if (parent === cursor) {
      break;
    }

    cursor = parent;
  }

  throw new Error(`PDF file not found: ${inputArg}`);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const inputArg = args.find((arg) => !arg.startsWith("--"));
  if (!inputArg) {
    throw new Error(
      "Usage: pnpm --filter @pdf2md/core test-run <path-to-pdf> [--detect-truncation] [--no-tables] [--no-headings] [--no-emphasis] [--no-line-normalization] [--no-cjk-spacing]",
    );
  }

  const knownFlags = new Set([
    "--detect-truncation",
    "--no-tables",
    "--no-headings",
    "--no-emphasis",
    "--no-line-normalization",
    "--no-cjk-spacing",
  ]);
  for (const arg of args) {
    if (arg.startsWith("--") && !knownFlags.has(arg)) {
      throw new Error(`Unknown flag: ${arg}`);
    }
  }

  const inputPath = await resolveInputPath(inputArg);
  const pdfBuffer = await readFile(inputPath);

  const diagnostics: ConversionDiagnostic[] = [];
  const option: Option = {
    processing: {
      tableDetection: !args.includes("--no-tables"),
      headingDetection: !args.includes("--no-headings"),
      emphasisDetection: !args.includes("--no-emphasis"),
      lineNormalization: !args.includes("--no-line-normalization"),
      cjkSpacingNormalization: !args.includes("--no-cjk-spacing"),
    },
    diagnostics: args.includes("--detect-truncation")
      ? {
          detectTruncatedContent: true,
          onDiagnostic: (diagnostic) => {
            diagnostics.push(diagnostic);
          },
        }
      : undefined,
  };

  const markdown = await convertPdfToMarkdown(new Uint8Array(pdfBuffer), option);

  const baseName = path.basename(inputPath, path.extname(inputPath));
  const outputDir = path.dirname(inputPath);
  const markdownPath = path.join(outputDir, `${baseName}.md`);
  await writeFile(markdownPath, markdown, "utf8");
  console.log(`Markdown: ${markdownPath}`);

  if (diagnostics.length > 0) {
    console.log(`Warnings (${diagnostics.length}):`);
    for (const diagnostic of diagnostics) {
      console.log(
        `- page ${diagnostic.page}, block ${diagnostic.blockIndex}, ${diagnostic.confidence}: ${diagnostic.message}`,
      );
      console.log(`  excerpt: ${diagnostic.excerpt}`);
    }
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(message);
  process.exitCode = 1;
});
