import { getDominantLineFont, getRawLineText, isBoldFont, isItalicFont } from "./font-utils";
import { average, toNumber } from "./math";
import { mergeLineTexts, normalizeInlineText } from "./text-utils";
import type {
  ParsedBlock,
  ParsedImageBlock,
  ParsedLine,
  ParsedPage,
  ParsedPageContent,
  ResolvedOption,
  StructuredTextJson,
} from "./types";

function parsePageData(
  pageIndex: number,
  pageWidth: number,
  parsed: StructuredTextJson,
  option: ResolvedOption,
): ParsedPage {
  const blocks: ParsedBlock[] = [];
  const lines: ParsedLine[] = [];
  const content: ParsedPageContent[] = [];
  const images: ParsedImageBlock[] = [];
  const rawBlocks = Array.isArray(parsed.blocks) ? parsed.blocks : [];
  let imageIndex = 0;

  for (let blockIndex = 0; blockIndex < rawBlocks.length; blockIndex += 1) {
    const rawBlock = rawBlocks[blockIndex];

    if (rawBlock.type === "image") {
      if (!option.processing.extractImages) {
        continue;
      }

      images.push({
        pageIndex,
        imageIndex,
        x: toNumber(rawBlock.bbox?.x),
        y: toNumber(rawBlock.bbox?.y),
        w: toNumber(rawBlock.bbox?.w),
        h: toNumber(rawBlock.bbox?.h),
        markdown: "",
      });
      content.push({ kind: "image", imageIndex });
      imageIndex += 1;
      continue;
    }

    if (rawBlock.type !== "text" || !Array.isArray(rawBlock.lines) || rawBlock.lines.length === 0) {
      continue;
    }

    const blockX = toNumber(rawBlock.bbox?.x);
    const blockY = toNumber(rawBlock.bbox?.y);
    const blockW = toNumber(rawBlock.bbox?.w);
    const blockH = toNumber(rawBlock.bbox?.h);
    const blockLines: ParsedLine[] = [];

    for (const rawLine of rawBlock.lines) {
      const text = normalizeInlineText(
        getRawLineText(rawLine),
        option.processing.cjkSpacingNormalization,
      );
      if (!text) {
        continue;
      }

      const font = getDominantLineFont(rawLine);
      const bbox = rawLine.bbox;
      const parsedLine: ParsedLine = {
        pageIndex,
        blockIndex,
        blockX,
        blockWidth: blockW,
        blockHeight: blockH,
        x: toNumber(rawLine.x, toNumber(bbox?.x, blockX)),
        y: toNumber(rawLine.y, toNumber(bbox?.y, blockY)),
        w: toNumber(bbox?.w),
        h: toNumber(bbox?.h, toNumber(font?.size, 0)),
        text,
        fontSize: toNumber(font?.size, 0),
        bold: isBoldFont(font),
        italic: isItalicFont(font),
      };

      blockLines.push(parsedLine);
      lines.push(parsedLine);
    }

    if (blockLines.length === 0) {
      continue;
    }

    const blockText = mergeLineTexts(
      blockLines.map((line) => line.text),
      option.processing.lineNormalization,
    );
    if (!blockText) {
      continue;
    }

    const characterCounts = blockLines.map((line) => Math.max(1, line.text.replace(/\s+/g, "").length));
    const totalChars = characterCounts.reduce((sum, count) => sum + count, 0);
    const boldChars = blockLines.reduce(
      (sum, line, index) => sum + (line.bold ? characterCounts[index] : 0),
      0,
    );
    const italicChars = blockLines.reduce(
      (sum, line, index) => sum + (line.italic ? characterCounts[index] : 0),
      0,
    );

    blocks.push({
      pageIndex,
      blockIndex,
      x: blockX,
      y: blockY,
      w: blockW,
      h: blockH,
      lines: blockLines,
      text: blockText,
      avgFontSize: average(blockLines.map((line) => line.fontSize).filter((size) => size > 0)),
      maxFontSize: Math.max(...blockLines.map((line) => line.fontSize), 0),
      boldRatio: totalChars > 0 ? boldChars / totalChars : 0,
      italicRatio: totalChars > 0 ? italicChars / totalChars : 0,
    });
    content.push({ kind: "text", blockIndex });
  }

  return { index: pageIndex, width: pageWidth, blocks, lines, content, images };
}

export { parsePageData };
