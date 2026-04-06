import { average, clusterNumbers } from "./math";
import {
  appendTableCellText,
  applyMarkdownStyle,
  escapeTableCell,
  normalizeParagraphText,
} from "./text-utils";
import type { ParsedLine, ParsedPage, ResolvedOption, TableRegion, TableRow } from "./types";

function groupLinesIntoRows(lines: ParsedLine[], yTolerance: number): TableRow[] {
  if (lines.length === 0) {
    return [];
  }

  const sorted = [...lines].sort((a, b) => (a.y === b.y ? a.x - b.x : a.y - b.y));
  const rows: TableRow[] = [];

  for (const line of sorted) {
    const current = rows[rows.length - 1];
    if (!current || Math.abs(line.y - current.y) > yTolerance) {
      rows.push({ y: line.y, lines: [line] });
      continue;
    }

    current.lines.push(line);
    current.y = (current.y * (current.lines.length - 1) + line.y) / current.lines.length;
  }

  return rows;
}

function getApproximateColumnCount(row: TableRow): number {
  return clusterNumbers(
    row.lines.map((line) => line.x),
    10,
  ).length;
}

function getRowTextStats(row: TableRow): {
  compactLength: number;
  symbolRatio: number;
  longTokenCount: number;
  averageTokenLength: number;
  digitCount: number;
} {
  const compactText = row.lines.map((line) => line.text).join("").replace(/\s+/g, "");
  const alphaNumericCount = (compactText.match(/[\p{L}\p{N}]/gu) ?? []).length;
  const digitCount = (compactText.match(/\p{N}/gu) ?? []).length;
  const symbolRatio = compactText.length > 0 ? 1 - alphaNumericCount / compactText.length : 1;
  const tokenLengths = row.lines
    .map((line) => line.text.replace(/\s+/g, "").length)
    .filter((length) => length > 0);
  const longTokenCount = tokenLengths.filter((length) => length >= 4).length;
  const averageTokenLength = tokenLengths.length > 0 ? average(tokenLengths) : 0;

  return {
    compactLength: compactText.length,
    symbolRatio,
    longTokenCount,
    averageTokenLength,
    digitCount,
  };
}

function isDecorativeRow(row: TableRow): boolean {
  const stats = getRowTextStats(row);
  if (stats.compactLength === 0) {
    return true;
  }

  return (
    (row.lines.length >= 8 && stats.averageTokenLength <= 4.5 && stats.longTokenCount <= 2) ||
    (row.lines.length >= 10 && stats.digitCount <= 2 && stats.averageTokenLength <= 8)
  );
}

function isSymbolHeavyRow(row: TableRow): boolean {
  const stats = getRowTextStats(row);
  return stats.symbolRatio > 0.55 && stats.longTokenCount < 2;
}

function findNearestAnchorIndex(x: number, anchors: number[]): number {
  let nearestIndex = 0;
  let nearestDistance = Number.POSITIVE_INFINITY;

  for (let index = 0; index < anchors.length; index += 1) {
    const distance = Math.abs(x - anchors[index]);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = index;
    }
  }

  return nearestIndex;
}

function resolveAnchorIndex(line: ParsedLine, anchors: number[]): number {
  const candidateIndices: number[] = [];
  const blockStart = line.blockX - 4;
  const blockEnd = line.blockX + line.blockWidth + 4;

  for (let index = 0; index < anchors.length; index += 1) {
    const anchor = anchors[index];
    if (anchor >= blockStart && anchor <= blockEnd) {
      candidateIndices.push(index);
    }
  }

  if (candidateIndices.length === 1) {
    return candidateIndices[0];
  }

  return findNearestAnchorIndex(line.x, anchors);
}

function renderTable(regionRows: TableRow[], anchors: number[], option: ResolvedOption): string {
  const rawRows: Array<{ cells: string[]; boldTokenCount: number }> = [];

  for (const row of regionRows) {
    if (isDecorativeRow(row)) {
      continue;
    }

    const cells = Array.from({ length: anchors.length }, () => "");
    let boldTokenCount = 0;

    for (const line of row.lines.sort((left, right) => left.x - right.x)) {
      const anchorIndex = resolveAnchorIndex(line, anchors);
      const lineText = option.processing.emphasisDetection
        ? applyMarkdownStyle(line.text, line.bold, line.italic)
        : line.text;
      cells[anchorIndex] = appendTableCellText(cells[anchorIndex], lineText);
      if (line.bold) {
        boldTokenCount += 1;
      }
    }

    if (cells.every((cell) => cell.length === 0)) {
      continue;
    }

    const previousRow = rawRows[rawRows.length - 1];
    const firstCellEmpty = cells[0].length === 0;
    if (previousRow && firstCellEmpty) {
      for (let column = 0; column < cells.length; column += 1) {
        if (cells[column]) {
          previousRow.cells[column] = appendTableCellText(previousRow.cells[column], cells[column]);
        }
      }
      previousRow.boldTokenCount += boldTokenCount;
      continue;
    }

    rawRows.push({ cells, boldTokenCount });
  }

  if (rawRows.length < 2) {
    return "";
  }

  const firstBoldRowIndex = rawRows.findIndex((row) => row.boldTokenCount >= 2);
  const trimmedRows = firstBoldRowIndex > 0 ? rawRows.slice(firstBoldRowIndex) : rawRows;
  if (trimmedRows.length < 2) {
    return "";
  }

  const activeColumns = Array.from({ length: anchors.length }, (_, index) => index).filter(
    (columnIndex) => trimmedRows.some((row) => row.cells[columnIndex]?.length > 0),
  );
  if (activeColumns.length < 2) {
    return "";
  }

  const compactRows = trimmedRows.map((row) =>
    activeColumns.map((columnIndex) => normalizeParagraphText(row.cells[columnIndex] ?? "")),
  );
  const header = compactRows[0].map((cell, index) => (cell.length > 0 ? cell : `Column ${index + 1}`));
  const body = compactRows.slice(1);
  if (body.length === 0) {
    return "";
  }

  const headerLine = `| ${header.map(escapeTableCell).join(" | ")} |`;
  const separatorLine = `| ${header.map(() => "---").join(" | ")} |`;
  const bodyLines = body.map((row) => `| ${row.map(escapeTableCell).join(" | ")} |`);

  return [headerLine, separatorLine, ...bodyLines].join("\n");
}

function detectTableRegions(page: ParsedPage, bodyFontSize: number, option: ResolvedOption): TableRegion[] {
  const candidateLines = page.lines.filter((line) => {
    if (line.fontSize <= 0 || line.blockHeight <= 0 || line.blockHeight > 160) {
      return false;
    }

    const smallTextByBody = line.fontSize <= bodyFontSize - 0.75;
    const compactTabularText = line.fontSize <= 7.5 && line.blockHeight <= 18;
    return smallTextByBody || compactTabularText;
  });
  if (candidateLines.length < 12) {
    return [];
  }

  const rows = groupLinesIntoRows(candidateLines, 2.5);
  if (rows.length < 4) {
    return [];
  }

  const seedIndices: number[] = [];
  for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex];
    const columnCount = getApproximateColumnCount(row);
    const minX = Math.min(...row.lines.map((line) => line.x));
    const maxX = Math.max(...row.lines.map((line) => line.x + line.w));
    const stats = getRowTextStats(row);

    if (
      columnCount >= 3 &&
      maxX - minX >= 110 &&
      !isDecorativeRow(row) &&
      !isSymbolHeavyRow(row) &&
      stats.longTokenCount >= 2 &&
      stats.symbolRatio <= 0.45
    ) {
      seedIndices.push(rowIndex);
    }
  }

  if (seedIndices.length === 0) {
    return [];
  }

  const claimedRows = new Set<number>();
  const regions: TableRegion[] = [];
  const maxRowGap = 24;

  for (const seedIndex of seedIndices) {
    if (claimedRows.has(seedIndex)) {
      continue;
    }

    let endIndex = seedIndex;
    while (endIndex + 1 < rows.length && rows[endIndex + 1].y - rows[endIndex].y <= maxRowGap) {
      endIndex += 1;
    }

    const regionRows = rows.slice(seedIndex, endIndex + 1);
    const analysisRows = regionRows.filter((row) => !isDecorativeRow(row) && !isSymbolHeavyRow(row));
    if (analysisRows.length < 3) {
      continue;
    }

    const anchorClusters = clusterNumbers(
      analysisRows.flatMap((row) => row.lines.map((line) => line.x)),
      12,
    );
    const minAnchorSupport = Math.max(2, Math.floor(analysisRows.length * 0.25));
    let anchors = anchorClusters
      .filter((cluster) => cluster.count >= minAnchorSupport)
      .map((cluster) => cluster.center)
      .sort((a, b) => a - b);

    if (anchors.length < 3 || anchors[anchors.length - 1] - anchors[0] < 110) {
      continue;
    }

    const anchorRowSupport = Array.from({ length: anchors.length }, () => 0);
    for (const row of analysisRows) {
      const populatedColumns = new Set<number>();
      for (const line of row.lines) {
        populatedColumns.add(resolveAnchorIndex(line, anchors));
      }
      for (const columnIndex of populatedColumns) {
        anchorRowSupport[columnIndex] += 1;
      }
    }

    const minRowSupport = Math.max(2, Math.floor(analysisRows.length * 0.2));
    const supportedAnchors = anchors.filter(
      (_anchor, index) => anchorRowSupport[index] >= minRowSupport,
    );
    if (supportedAnchors.length >= 3) {
      anchors = supportedAnchors;
    }

    const recomputedSupport = Array.from({ length: anchors.length }, () => 0);
    for (const row of analysisRows) {
      const populatedColumns = new Set<number>();
      for (const line of row.lines) {
        populatedColumns.add(resolveAnchorIndex(line, anchors));
      }
      for (const columnIndex of populatedColumns) {
        recomputedSupport[columnIndex] += 1;
      }
    }

    if (anchors.length > 8) {
      anchors = anchors
        .map((anchor, index) => ({ anchor, support: recomputedSupport[index] ?? 0 }))
        .sort((left, right) => right.support - left.support)
        .slice(0, 8)
        .map((item) => item.anchor)
        .sort((a, b) => a - b);
    }

    if (anchors.length < 3 || anchors[anchors.length - 1] - anchors[0] < 110) {
      continue;
    }

    let rowsWithThreeColumns = 0;
    for (const row of analysisRows) {
      const columns = new Set<number>();
      for (const line of row.lines) {
        columns.add(resolveAnchorIndex(line, anchors));
      }
      if (columns.size >= 3) {
        rowsWithThreeColumns += 1;
      }
    }

    if (rowsWithThreeColumns < 2) {
      continue;
    }

    const markdown = renderTable(regionRows, anchors, option);
    if (!markdown) {
      continue;
    }

    const blockIndices = new Set<number>(regionRows.flatMap((row) => row.lines.map((line) => line.blockIndex)));
    for (let rowIndex = seedIndex; rowIndex <= endIndex; rowIndex += 1) {
      claimedRows.add(rowIndex);
    }

    regions.push({
      id: `${page.index}:${seedIndex}-${endIndex}`,
      anchors,
      rows: regionRows,
      blockIndices,
      markdown,
    });
  }

  return regions;
}

export { detectTableRegions };

