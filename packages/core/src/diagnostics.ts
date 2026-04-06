import { TERMINAL_PUNCTUATION_REGEX, TEXT_ENDING_REGEX } from "./constants";
import type { ConversionDiagnostic, ParsedPage } from "./types";

function createExcerpt(text: string, maxLength = 90): string {
  if (text.length <= maxLength) {
    return text;
  }

  return `${text.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

function collectTruncationDiagnostics(pages: ParsedPage[], bodyFontSize: number): ConversionDiagnostic[] {
  const diagnostics: ConversionDiagnostic[] = [];
  const seen = new Set<string>();

  for (const page of pages) {
    const blocks = [...page.blocks].sort((left, right) =>
      left.y === right.y ? left.x - right.x : left.y - right.y,
    );

    for (let index = 0; index < blocks.length; index += 1) {
      const block = blocks[index];
      if (block.lines.length === 0) {
        continue;
      }

      if (block.text.includes("�")) {
        const key = `${page.index}:${block.blockIndex}:replacement`;
        if (!seen.has(key)) {
          seen.add(key);
          diagnostics.push({
            code: "possible-truncated-content",
            message: "OCR text includes replacement glyphs; source text may be missing or corrupted.",
            page: page.index + 1,
            blockIndex: block.blockIndex,
            excerpt: createExcerpt(block.text),
            confidence: "medium",
          });
        }
      }

      const headingLike = block.maxFontSize >= bodyFontSize * 1.2 || block.boldRatio >= 0.75;
      if (headingLike || block.avgFontSize <= bodyFontSize * 0.8 || block.lines.length > 2) {
        continue;
      }

      const lastLine = block.lines[block.lines.length - 1];
      const lineText = lastLine.text.trim();
      if (
        lineText.length < 16 ||
        TERMINAL_PUNCTUATION_REGEX.test(lineText) ||
        !TEXT_ENDING_REGEX.test(lineText) ||
        /[-‐‑–—]$/u.test(lineText)
      ) {
        continue;
      }

      const blockRight = block.x + block.w;
      const reachesBlockEdge = lastLine.x + lastLine.w >= blockRight - Math.max(2, bodyFontSize * 0.25);
      const nearPageRight = blockRight >= page.width * 0.9;
      const wideBlock = block.w >= page.width * 0.38;
      if (!(nearPageRight && reachesBlockEdge && wideBlock)) {
        continue;
      }

      const nextBlock = blocks[index + 1];
      const continuationLikely =
        nextBlock !== undefined &&
        Math.abs(nextBlock.x - block.x) <= Math.max(12, bodyFontSize * 1.6) &&
        nextBlock.y - (block.y + block.h) <= Math.max(20, bodyFontSize * 2.8);
      if (continuationLikely) {
        continue;
      }

      const key = `${page.index}:${block.blockIndex}:edge`;
      if (!seen.has(key)) {
        seen.add(key);
        diagnostics.push({
          code: "possible-truncated-content",
          message: "Line ends near page/block edge without terminal punctuation; OCR output may be cut off.",
          page: page.index + 1,
          blockIndex: block.blockIndex,
          excerpt: createExcerpt(lineText),
          confidence: "low",
        });
      }
    }
  }

  return diagnostics;
}

export { collectTruncationDiagnostics };

