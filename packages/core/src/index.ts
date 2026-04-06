import { PdfMarkdownConverter } from "./converter";
import type { Option } from "./types";

export type { ConversionDiagnostic, Option } from "./types";

const defaultConverter = new PdfMarkdownConverter();

export async function convertPdfToMarkdown(
  pdfBytes: Uint8Array,
  option?: Option,
): Promise<string> {
  return defaultConverter.convert(pdfBytes, option);
}

