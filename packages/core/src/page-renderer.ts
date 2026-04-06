import { renderNormalBlock } from "./block-renderer";
import { stitchAdjacentBlocks } from "./block-stitcher";
import { detectTableRegions } from "./table-detector";
import type { ParsedBlock, ParsedPage, ResolvedOption, TableRegion } from "./types";

type PageRendererStrategies = {
  tableDetector: (
    page: ParsedPage,
    bodyFontSize: number,
    option: ResolvedOption,
  ) => TableRegion[];
  blockStitcher: (
    blocks: ParsedBlock[],
    bodyFontSize: number,
    pageWidth: number,
    option: ResolvedOption,
  ) => ParsedBlock[];
  blockRenderer: (
    block: ParsedBlock,
    bodyFontSize: number,
    pageWidth: number,
    option: ResolvedOption,
  ) => string;
};

function createPageRenderer(
  strategies: Partial<PageRendererStrategies> = {},
): (page: ParsedPage, bodyFontSize: number, option: ResolvedOption) => string[] {
  const resolvedStrategies: PageRendererStrategies = {
    tableDetector: detectTableRegions,
    blockStitcher: stitchAdjacentBlocks,
    blockRenderer: renderNormalBlock,
    ...strategies,
  };

  return (page: ParsedPage, bodyFontSize: number, option: ResolvedOption): string[] => {
    const tableRegions = option.processing.tableDetection
      ? resolvedStrategies.tableDetector(page, bodyFontSize, option)
      : [];
    const regionByBlock = new Map<number, TableRegion>();
    const blockByIndex = new Map(page.blocks.map((block) => [block.blockIndex, block]));
    const imageByIndex = new Map(page.images.map((image) => [image.imageIndex, image]));

    for (const region of tableRegions) {
      for (const blockIndex of region.blockIndices) {
        regionByBlock.set(blockIndex, region);
      }
    }

    const emittedRegions = new Set<string>();
    const output: string[] = [];
    let pendingTextBlocks: ParsedBlock[] = [];
    const contentEntries =
      page.content.length > 0
        ? page.content
        : page.blocks.map((block) => ({ kind: "text", blockIndex: block.blockIndex } as const));

    const flushPending = (): void => {
      if (pendingTextBlocks.length === 0) {
        return;
      }

      const stitched = resolvedStrategies.blockStitcher(
        pendingTextBlocks,
        bodyFontSize,
        page.width,
        option,
      );
      for (const block of stitched) {
        const rendered = resolvedStrategies.blockRenderer(block, bodyFontSize, page.width, option);
        if (rendered) {
          output.push(rendered);
        }
      }
      pendingTextBlocks = [];
    };

    for (const entry of contentEntries) {
      if (entry.kind === "image") {
        flushPending();
        const image = imageByIndex.get(entry.imageIndex);
        if (image?.markdown) {
          output.push(image.markdown);
        }
        continue;
      }

      const block = blockByIndex.get(entry.blockIndex);
      if (!block) {
        continue;
      }

      const region = regionByBlock.get(block.blockIndex);
      if (region) {
        flushPending();
        if (!emittedRegions.has(region.id)) {
          output.push(region.markdown);
          emittedRegions.add(region.id);
        }
        continue;
      }

      pendingTextBlocks.push(block);
    }

    flushPending();
    return output;
  };
}

export { createPageRenderer };
