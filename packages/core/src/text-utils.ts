import { CJK_NEIGHBOR_SPACE_REGEX, CJK_TOKEN_REGEX } from "./constants";

function normalizeInlineText(text: string, normalizeCjkSpacing: boolean): string {
  const collapsed = text.replace(/\s+/g, " ").trim();
  if (!normalizeCjkSpacing) {
    return collapsed;
  }

  return normalizeCjkSpacingOnly(collapsed);
}

function normalizeCjkSpacingOnly(text: string): string {
  return text.replace(CJK_NEIGHBOR_SPACE_REGEX, "$1");
}

function normalizeParagraphText(text: string): string {
  return text
    .replace(/\b([A-Z])\s+([A-Z]{2,})\b/g, "$1$2")
    .replace(/\s+/g, " ")
    .trim();
}

function shouldJoinWithoutSpace(previousToken: string, currentToken: string): boolean {
  return (
    previousToken.length > 0 &&
    currentToken.length > 0 &&
    CJK_TOKEN_REGEX.test(previousToken) &&
    CJK_TOKEN_REGEX.test(currentToken)
  );
}

function mergeLineTexts(lines: string[], normalizeLineBreaks: boolean): string {
  if (!normalizeLineBreaks) {
    return lines.map((line) => normalizeParagraphText(line)).join("\n").trim();
  }

  let merged = "";
  for (const line of lines) {
    if (merged.length === 0) {
      merged = line;
      continue;
    }

    if (merged.endsWith("-") && /^[a-z]/.test(line)) {
      merged = `${merged.slice(0, -1)}${line}`;
      continue;
    }

    const previousToken = merged.match(/(\S+)$/)?.[1] ?? "";
    if (shouldJoinWithoutSpace(previousToken, line)) {
      merged = `${merged}${line}`;
      continue;
    }

    merged = `${merged} ${line}`;
  }

  return normalizeParagraphText(merged);
}

function applyMarkdownStyle(text: string, bold: boolean, italic: boolean): string {
  if (!text) {
    return text;
  }

  if (bold && italic) {
    return `***${text}***`;
  }

  if (bold) {
    return `**${text}**`;
  }

  if (italic) {
    return `*${text}*`;
  }

  return text;
}

function appendTableCellText(existing: string, next: string): string {
  if (!existing) {
    return next;
  }

  if (!next) {
    return existing;
  }

  return `${existing} ${next}`.replace(/\s+/g, " ").trim();
}

function escapeTableCell(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/\n/g, "<br>");
}

export {
  appendTableCellText,
  applyMarkdownStyle,
  escapeTableCell,
  mergeLineTexts,
  normalizeCjkSpacingOnly,
  normalizeInlineText,
  normalizeParagraphText,
};

