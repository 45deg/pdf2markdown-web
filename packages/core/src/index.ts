import { PdfMarkdownConverter } from "./converter";
import type { ConversionResult, Option } from "./types";

export type { ConversionDiagnostic, ConversionResult, ExtractedImage, Option } from "./types";

const defaultConverter = new PdfMarkdownConverter();

export async function convertPdfToMarkdown(
  pdfBytes: Uint8Array,
  option?: Option,
): Promise<string> {
  return defaultConverter.convert(pdfBytes, option);
}

export async function convertPdfToMarkdownWithAssets(
  pdfBytes: Uint8Array,
  option?: Option,
): Promise<ConversionResult> {
  return defaultConverter.convertWithAssets(pdfBytes, option);
}
