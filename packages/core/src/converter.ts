import * as mupdf from "mupdf";
import { collectTruncationDiagnostics } from "./diagnostics";
import { median, toNumber } from "./math";
import { resolveOptions } from "./options";
import { parsePageData } from "./page-parser";
import { createPageRenderer } from "./page-renderer";
import type { Option, ParsedPage, StructuredTextJson } from "./types";

type RenderPage = (page: ParsedPage, bodyFontSize: number, option: ReturnType<typeof resolveOptions>) => string[];

class PdfMarkdownConverter {
  private readonly renderPage: RenderPage;

  constructor(renderPage: RenderPage = createPageRenderer()) {
    this.renderPage = renderPage;
  }

  async convert(pdfBytes: Uint8Array, option?: Option): Promise<string> {
    const resolvedOption = resolveOptions(option);
    const document = mupdf.Document.openDocument(pdfBytes, "application/pdf");

    try {
      const pages: ParsedPage[] = [];
      const allFontSizes: number[] = [];
      const pageCount = document.countPages();

      for (let pageIndex = 0; pageIndex < pageCount; pageIndex += 1) {
        const page = document.loadPage(pageIndex);

        try {
          const [x0, , x1] = page.getBounds();
          const pageWidth = Math.max(1, toNumber(x1) - toNumber(x0));
          const structuredText = page.toStructuredText("preserve-spans,preserve-whitespace");

          try {
            const parsed = JSON.parse(structuredText.asJSON()) as StructuredTextJson;
            const parsedPage = parsePageData(pageIndex, pageWidth, parsed, resolvedOption);
            pages.push(parsedPage);
            allFontSizes.push(
              ...parsedPage.lines.map((line) => line.fontSize).filter((fontSize) => fontSize > 0),
            );
          } finally {
            structuredText.destroy();
          }
        } finally {
          page.destroy();
        }
      }

      const primaryFontCandidates = allFontSizes.filter((fontSize) => fontSize >= 8 && fontSize <= 14);
      const fallbackFontCandidates = allFontSizes.filter((fontSize) => fontSize >= 6 && fontSize <= 14);
      const bodyFontSize =
        median(primaryFontCandidates) || median(fallbackFontCandidates) || median(allFontSizes) || 10;

      if (resolvedOption.diagnostics.detectTruncatedContent && resolvedOption.diagnostics.onDiagnostic) {
        for (const diagnostic of collectTruncationDiagnostics(pages, bodyFontSize)) {
          resolvedOption.diagnostics.onDiagnostic(diagnostic);
        }
      }

      const markdownBlocks = pages
        .flatMap((page) => this.renderPage(page, bodyFontSize, resolvedOption))
        .filter(Boolean);

      return markdownBlocks.join("\n\n").trim();
    } finally {
      document.destroy();
    }
  }
}

export { PdfMarkdownConverter };

