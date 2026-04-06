import { TERMINAL_PUNCTUATION_REGEX, TEXT_ENDING_REGEX } from "./constants";
import { isLikelyHeading } from "./block-renderer";
import { mergeLineTexts, normalizeCjkSpacingOnly } from "./text-utils";
import type { ParsedBlock, ResolvedOption } from "./types";

function isContinuationStarter(text: string): boolean {
  return /^[\p{L}\p{N}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}（(「『【［]/u.test(
    text,
  );
}

function shouldJoinAdjacentBlocks(
  current: ParsedBlock,
  next: ParsedBlock,
  bodyFontSize: number,
  pageWidth: number,
): boolean {
  if (!current.text || !next.text) {
    return false;
  }

  if (
    isLikelyHeading(current, bodyFontSize, pageWidth) ||
    isLikelyHeading(next, bodyFontSize, pageWidth)
  ) {
    return false;
  }

  if (
    current.text.length < 8 ||
    TERMINAL_PUNCTUATION_REGEX.test(current.text) ||
    !TEXT_ENDING_REGEX.test(current.text) ||
    /^[•●■◆※]/u.test(next.text)
  ) {
    return false;
  }

  const currentStartsSection = /^\s*(?:第?\d+|[0-9]+)\s*[.)．]/u.test(current.text);
  const nextStartsSubItem = /^\s*[（(][0-9０-９一二三四五六七八九十]+[）)]/u.test(next.text);
  if (currentStartsSection && nextStartsSubItem) {
    return false;
  }

  const gap = next.y - (current.y + current.h);
  if (gap < -Math.max(8, bodyFontSize * 1.1) || gap > Math.max(10, bodyFontSize * 2)) {
    return false;
  }

  if (Math.abs(current.avgFontSize - next.avgFontSize) > 2.5) {
    return false;
  }

  const alignedLeft = Math.abs(next.x - current.x) <= Math.max(22, bodyFontSize * 3);
  const currentNearRightEdge = current.x + current.w >= pageWidth * 0.82;
  const hiraganaHeavy = /\p{Script=Hiragana}/u.test(current.text);
  const currentFlowLike = current.w >= pageWidth * 0.32 || current.text.length >= 20 || hiraganaHeavy;
  return (
    currentFlowLike &&
    (alignedLeft || currentNearRightEdge) &&
    isContinuationStarter(next.text)
  );
}

function isSkippableInterruption(
  base: ParsedBlock,
  continuation: ParsedBlock,
  candidate: ParsedBlock,
  bodyFontSize: number,
  pageWidth: number,
): boolean {
  if (!candidate.text || isLikelyHeading(candidate, bodyFontSize, pageWidth)) {
    return false;
  }

  const shortish = candidate.text.length <= 48 || candidate.w <= pageWidth * 0.22;
  const rightOfFlow =
    candidate.x >= Math.min(base.x, continuation.x) + Math.max(base.w, continuation.w) * 0.65 ||
    candidate.x >= pageWidth * 0.52;
  const narrow = candidate.w <= pageWidth * 0.5;
  return shortish && rightOfFlow && narrow;
}

function normalizeContinuationPrefix(currentText: string, nextText: string): string {
  if (
    !TERMINAL_PUNCTUATION_REGEX.test(currentText) &&
    /^問[0-9０-９]+\s*(?=ください)/u.test(nextText)
  ) {
    return nextText.replace(/^問[0-9０-９]+\s*/u, "");
  }

  return nextText;
}

function mergeAdjacentBlocks(
  current: ParsedBlock,
  next: ParsedBlock,
  option: ResolvedOption,
): ParsedBlock {
  const normalizedNextText = normalizeContinuationPrefix(current.text, next.text);
  const mergedText = mergeLineTexts(
    [current.text, normalizedNextText],
    option.processing.lineNormalization,
  );
  const normalizedMergedText = option.processing.cjkSpacingNormalization
    ? normalizeCjkSpacingOnly(mergedText)
    : mergedText;
  const currentWeight = Math.max(1, current.text.length);
  const nextWeight = Math.max(1, next.text.length);
  const left = Math.min(current.x, next.x);
  const top = Math.min(current.y, next.y);
  const right = Math.max(current.x + current.w, next.x + next.w);
  const bottom = Math.max(current.y + current.h, next.y + next.h);

  return {
    pageIndex: current.pageIndex,
    blockIndex: current.blockIndex,
    x: left,
    y: top,
    w: right - left,
    h: bottom - top,
    lines: [...current.lines, ...next.lines],
    text: normalizedMergedText,
    avgFontSize:
      (current.avgFontSize * currentWeight + next.avgFontSize * nextWeight) /
      (currentWeight + nextWeight),
    maxFontSize: Math.max(current.maxFontSize, next.maxFontSize),
    boldRatio: (current.boldRatio * currentWeight + next.boldRatio * nextWeight) / (currentWeight + nextWeight),
    italicRatio:
      (current.italicRatio * currentWeight + next.italicRatio * nextWeight) /
      (currentWeight + nextWeight),
  };
}

function stitchAdjacentBlocks(
  blocks: ParsedBlock[],
  bodyFontSize: number,
  pageWidth: number,
  option: ResolvedOption,
): ParsedBlock[] {
  if (!option.processing.lineNormalization || blocks.length <= 1) {
    return blocks;
  }

  const stitched: ParsedBlock[] = [];
  let index = 0;

  while (index < blocks.length) {
    let current = blocks[index];
    index += 1;
    const deferred: ParsedBlock[] = [];

    while (index < blocks.length) {
      const next = blocks[index];
      if (shouldJoinAdjacentBlocks(current, next, bodyFontSize, pageWidth)) {
        current = mergeAdjacentBlocks(current, next, option);
        index += 1;
        continue;
      }

      let joinedWithLookahead = false;
      const maxLookahead = Math.min(blocks.length - 1, index + 3);
      for (let lookahead = index + 1; lookahead <= maxLookahead; lookahead += 1) {
        const candidate = blocks[lookahead];
        if (!shouldJoinAdjacentBlocks(current, candidate, bodyFontSize, pageWidth)) {
          continue;
        }

        const interruptions = blocks.slice(index, lookahead);
        if (
          interruptions.every((interruption) =>
            isSkippableInterruption(current, candidate, interruption, bodyFontSize, pageWidth),
          )
        ) {
          deferred.push(...interruptions);
          current = mergeAdjacentBlocks(current, candidate, option);
          index = lookahead + 1;
          joinedWithLookahead = true;
          break;
        }
      }

      if (joinedWithLookahead) {
        continue;
      }

      break;
    }

    stitched.push(current, ...deferred);
  }

  return stitched;
}

export { stitchAdjacentBlocks };

