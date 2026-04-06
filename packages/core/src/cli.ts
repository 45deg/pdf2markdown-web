#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { convertPdfToMarkdown } from "./index";

async function main() {
  const targetPath = process.argv[2];

  if (!targetPath) {
    console.error("Usage: pdf2md <path-to-pdf>");
    process.exit(1);
  }

  const absolutePath = resolve(process.cwd(), targetPath);
  const fileBuffer = await readFile(absolutePath);
  const markdown = await convertPdfToMarkdown(new Uint8Array(fileBuffer));
  process.stdout.write(markdown);
}

main().catch((error: unknown) => {
  if (error instanceof Error) {
    console.error(error.message);
    process.exit(1);
  }

  console.error(String(error));
  process.exit(1);
});
