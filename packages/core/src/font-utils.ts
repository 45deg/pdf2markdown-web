import type { StructuredFont, StructuredTextLine } from "./types";

function getRawLineText(line: StructuredTextLine): string {
  if (typeof line.text === "string") {
    return line.text;
  }

  if (Array.isArray(line.spans)) {
    return line.spans.map((span) => (typeof span.text === "string" ? span.text : "")).join("");
  }

  return "";
}

function getDominantLineFont(line: StructuredTextLine): StructuredFont | undefined {
  if (line.font && typeof line.font.size === "number") {
    return line.font;
  }

  if (!Array.isArray(line.spans) || line.spans.length === 0) {
    return undefined;
  }

  let dominant: StructuredFont | undefined;
  let longest = -1;
  for (const span of line.spans) {
    const textLength = typeof span.text === "string" ? span.text.length : 0;
    if (span.font && textLength > longest) {
      dominant = span.font;
      longest = textLength;
    }
  }

  return dominant ?? line.spans[0]?.font;
}

function isBoldFont(font: StructuredFont | undefined): boolean {
  if (!font) {
    return false;
  }

  const weight = (font.weight ?? "").toLowerCase();
  const name = (font.name ?? "").toLowerCase();
  return (
    weight.includes("bold") ||
    weight.includes("black") ||
    weight.includes("semibold") ||
    weight.includes("demi") ||
    name.includes("bold") ||
    name.includes("black") ||
    name.includes("semibold")
  );
}

function isItalicFont(font: StructuredFont | undefined): boolean {
  if (!font) {
    return false;
  }

  const style = (font.style ?? "").toLowerCase();
  const name = (font.name ?? "").toLowerCase();
  return style.includes("italic") || style.includes("oblique") || name.includes("italic");
}

export { getDominantLineFont, getRawLineText, isBoldFont, isItalicFont };

