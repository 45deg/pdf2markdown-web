import { uppercaseRatio } from "./math";
import { applyMarkdownStyle } from "./text-utils";
import type { ParsedBlock, ResolvedOption } from "./types";

type BlockRenderContext = {
  block: ParsedBlock;
  bodyFontSize: number;
  pageWidth: number;
  option: ResolvedOption;
};

type BlockRenderStrategy = {
  supports: (context: BlockRenderContext) => boolean;
  render: (context: BlockRenderContext) => string;
};

function isEnumeratedHeading(text: string): boolean {
  return /^(?:[A-Z]|[IVXLCDM]+|\d+)[.)]\s+/u.test(text);
}

function isLikelyHeading(block: ParsedBlock, bodyFontSize: number, pageWidth: number): boolean {
  if (!block.text || block.text.length > 120 || block.lines.length > 3) {
    return false;
  }

  if (/[.!?。！？]$/u.test(block.text)) {
    return false;
  }

  if (block.maxFontSize >= bodyFontSize * 1.2) {
    return true;
  }

  const uppercaseHeavy = uppercaseRatio(block.text) >= 0.55 && /[A-Za-z]/.test(block.text);
  const centered = block.x > pageWidth * 0.12 && block.x + block.w < pageWidth * 0.88;
  const boldish = block.boldRatio >= 0.55;
  return uppercaseHeavy || (centered && boldish) || isEnumeratedHeading(block.text);
}

function resolveHeadingLevel(block: ParsedBlock, bodyFontSize: number): number {
  if (block.maxFontSize >= bodyFontSize * 1.8) {
    return 1;
  }

  if (block.maxFontSize >= bodyFontSize * 1.35) {
    return 2;
  }

  return 3;
}

const noiseFilterStrategy: BlockRenderStrategy = {
  supports: ({ block, pageWidth }) =>
    !block.text ||
    (block.h > block.w * 3 && block.w < pageWidth * 0.12) ||
    (/^\d+$/u.test(block.text) &&
      block.text.length <= 3 &&
      (block.x < pageWidth * 0.08 || block.x + block.w > pageWidth * 0.92)),
  render: () => "",
};

const headingStrategy: BlockRenderStrategy = {
  supports: ({ block, bodyFontSize, pageWidth, option }) =>
    option.processing.headingDetection && isLikelyHeading(block, bodyFontSize, pageWidth),
  render: ({ block, bodyFontSize }) => {
    const level = resolveHeadingLevel(block, bodyFontSize);
    return `${"#".repeat(level)} ${block.text}`;
  },
};

const emphasisStrategy: BlockRenderStrategy = {
  supports: ({ block, option }) =>
    option.processing.emphasisDetection &&
    block.text.length <= 220 &&
    (block.boldRatio >= 0.8 || block.italicRatio >= 0.8),
  render: ({ block }) => applyMarkdownStyle(block.text, block.boldRatio >= 0.8, block.italicRatio >= 0.8),
};

const plainTextStrategy: BlockRenderStrategy = {
  supports: () => true,
  render: ({ block }) => block.text,
};

function createBlockRenderer(
  strategies: BlockRenderStrategy[] = [
    noiseFilterStrategy,
    headingStrategy,
    emphasisStrategy,
    plainTextStrategy,
  ],
): (context: BlockRenderContext) => string {
  return (context: BlockRenderContext): string => {
    const strategy = strategies.find((candidate) => candidate.supports(context));
    return strategy ? strategy.render(context) : "";
  };
}

const renderBlock = createBlockRenderer();

function renderNormalBlock(
  block: ParsedBlock,
  bodyFontSize: number,
  pageWidth: number,
  option: ResolvedOption,
): string {
  return renderBlock({ block, bodyFontSize, pageWidth, option });
}

export { isLikelyHeading, renderNormalBlock };

