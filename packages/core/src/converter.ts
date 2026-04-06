import * as mupdf from "mupdf";
import { collectTruncationDiagnostics } from "./diagnostics";
import { median, toNumber } from "./math";
import { resolveOptions } from "./options";
import { parsePageData } from "./page-parser";
import { createPageRenderer } from "./page-renderer";
import type { ConversionResult, ExtractedImage, Option, ParsedPage, StructuredTextJson } from "./types";

type RenderPage = (page: ParsedPage, bodyFontSize: number, option: ReturnType<typeof resolveOptions>) => string[];
const BASE_STRUCTURED_TEXT_OPTIONS = ["preserve-spans", "preserve-whitespace"] as const;

function resolveStructuredTextOptions(extractImages: boolean): string {
  if (!extractImages) {
    return BASE_STRUCTURED_TEXT_OPTIONS.join(",");
  }

  return [...BASE_STRUCTURED_TEXT_OPTIONS, "preserve-images"].join(",");
}

function toImageMarkdown(image: ExtractedImage): string {
  return `![${image.name}](${image.path})`;
}

function extractPageImages(structuredText: mupdf.StructuredText, pageIndex: number): ExtractedImage[] {
  const pageImages: ExtractedImage[] = [];
  let imageIndex = 0;

  structuredText.walk({
    onImageBlock: (_bbox, _transform, image) => {
      const localImageIndex = imageIndex;
      imageIndex += 1;
      let pixmap: mupdf.Pixmap | null = null;

      try {
        pixmap = image.toPixmap();
        const pngBytes = new Uint8Array(pixmap.asPNG());
        const imageName = `page-${pageIndex + 1}-image-${localImageIndex + 1}.png`;
        const imagePath = `images/${imageName}`;

        pageImages.push({
          id: `p${pageIndex + 1}-img${localImageIndex + 1}`,
          name: imageName,
          path: imagePath,
          mimeType: "image/png",
          page: pageIndex + 1,
          index: localImageIndex + 1,
          width: image.getWidth(),
          height: image.getHeight(),
          byteSize: pngBytes.byteLength,
          bytes: pngBytes,
        });
      } finally {
        if (pixmap) {
          pixmap.destroy();
        }
        image.destroy();
      }
    },
  });

  return pageImages;
}

class PdfMarkdownConverter {
  private readonly renderPage: RenderPage;

  constructor(renderPage: RenderPage = createPageRenderer()) {
    this.renderPage = renderPage;
  }

  async convert(pdfBytes: Uint8Array, option?: Option): Promise<string> {
    const result = await this.convertWithAssets(pdfBytes, option);
    return result.markdown;
  }

  async convertWithAssets(pdfBytes: Uint8Array, option?: Option): Promise<ConversionResult> {
    const resolvedOption = resolveOptions(option);
    const structuredTextOptions = resolveStructuredTextOptions(resolvedOption.processing.extractImages);
    const document = mupdf.Document.openDocument(pdfBytes, "application/pdf");

    try {
      const pages: ParsedPage[] = [];
      const allFontSizes: number[] = [];
      const extractedImages: ExtractedImage[] = [];
      const pageCount = document.countPages();

      for (let pageIndex = 0; pageIndex < pageCount; pageIndex += 1) {
        const page = document.loadPage(pageIndex);

        try {
          const [x0, , x1] = page.getBounds();
          const pageWidth = Math.max(1, toNumber(x1) - toNumber(x0));
          const structuredText = page.toStructuredText(structuredTextOptions);

          try {
            const parsed = JSON.parse(structuredText.asJSON()) as StructuredTextJson;
            const parsedPage = parsePageData(pageIndex, pageWidth, parsed, resolvedOption);

            if (resolvedOption.processing.extractImages) {
              const pageImages = extractPageImages(structuredText, pageIndex);
              extractedImages.push(...pageImages);

              for (const imageBlock of parsedPage.images) {
                const matchingImage = pageImages[imageBlock.imageIndex];
                if (!matchingImage) {
                  continue;
                }

                imageBlock.markdown = toImageMarkdown(matchingImage);
              }
            }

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

      return {
        markdown: markdownBlocks.join("\n\n").trim(),
        images: extractedImages,
      };
    } finally {
      document.destroy();
    }
  }
}

export { PdfMarkdownConverter };
