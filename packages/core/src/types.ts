export type BBox = {
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  flags?: number;
};

export type StructuredFont = {
  name?: string;
  family?: string;
  weight?: string;
  style?: string;
  size?: number;
};

export type StructuredTextSpan = {
  text?: string;
  font?: StructuredFont;
};

export type StructuredTextLine = {
  text?: string;
  spans?: StructuredTextSpan[];
  font?: StructuredFont;
  x?: number;
  y?: number;
  bbox?: BBox;
};

export type StructuredTextBlock = {
  type?: string;
  bbox?: BBox;
  lines?: StructuredTextLine[];
};

export type StructuredTextJson = {
  blocks?: StructuredTextBlock[];
};

export type ParsedLine = {
  pageIndex: number;
  blockIndex: number;
  blockX: number;
  blockWidth: number;
  blockHeight: number;
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  fontSize: number;
  bold: boolean;
  italic: boolean;
};

export type ParsedBlock = {
  pageIndex: number;
  blockIndex: number;
  x: number;
  y: number;
  w: number;
  h: number;
  lines: ParsedLine[];
  text: string;
  avgFontSize: number;
  maxFontSize: number;
  boldRatio: number;
  italicRatio: number;
};

export type ParsedPage = {
  index: number;
  width: number;
  blocks: ParsedBlock[];
  lines: ParsedLine[];
};

export type ConversionDiagnostic = {
  code: "possible-truncated-content";
  message: string;
  page: number;
  blockIndex: number;
  excerpt: string;
  confidence: "low" | "medium";
};

export type Option = {
  processing?: {
    tableDetection?: boolean;
    headingDetection?: boolean;
    emphasisDetection?: boolean;
    lineNormalization?: boolean;
    cjkSpacingNormalization?: boolean;
  };
  diagnostics?: {
    detectTruncatedContent?: boolean;
    onDiagnostic?: (diagnostic: ConversionDiagnostic) => void;
  };
};

export type ResolvedOption = {
  processing: Required<NonNullable<Option["processing"]>>;
  diagnostics: {
    detectTruncatedContent: boolean;
    onDiagnostic?: (diagnostic: ConversionDiagnostic) => void;
  };
};

export type TableRow = {
  y: number;
  lines: ParsedLine[];
};

export type TableRegion = {
  id: string;
  anchors: number[];
  rows: TableRow[];
  blockIndices: Set<number>;
  markdown: string;
};

export type NumberCluster = {
  center: number;
  count: number;
};
