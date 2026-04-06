import type { Option } from "@pdf2md/core"

export type CopyStatus = "idle" | "copied" | "failed"
export type Locale = "en" | "ja"

export type ConverterOptionsState = {
  tableDetection: boolean
  headingDetection: boolean
  emphasisDetection: boolean
  lineNormalization: boolean
  cjkSpacingNormalization: boolean
  extractImages: boolean
  detectTruncatedContent: boolean
}

export type LoadedPdf = {
  name: string
  bytes: Uint8Array
}

export type OptionItem = {
  key: keyof ConverterOptionsState
  label: Record<Locale, string>
  description: Record<Locale, string>
}

export const optionItems: OptionItem[] = [
  {
    key: "tableDetection",
    label: { en: "Table detection", ja: "テーブル検出" },
    description: {
      en: "Try to infer and render tables.",
      ja: "テーブルを推定してレンダリングします。",
    },
  },
  {
    key: "headingDetection",
    label: { en: "Heading detection", ja: "見出し検出" },
    description: {
      en: "Detect section headings by layout.",
      ja: "レイアウトから見出しを検出します。",
    },
  },
  {
    key: "emphasisDetection",
    label: { en: "Emphasis detection", ja: "強調検出" },
    description: {
      en: "Detect bold and italic text styles.",
      ja: "太字・斜体を検出します。",
    },
  },
  {
    key: "lineNormalization",
    label: { en: "Line normalization", ja: "改行正規化" },
    description: {
      en: "Normalize line wraps and spacing.",
      ja: "改行やスペースを正規化します。",
    },
  },
  {
    key: "cjkSpacingNormalization",
    label: { en: "CJK spacing normalization", ja: "CJKスペース正規化" },
    description: {
      en: "Improve spacing around CJK text.",
      ja: "CJK文字周辺のスペースを補正します。",
    },
  },
  {
    key: "extractImages",
    label: { en: "Extract images (XObject)", ja: "画像抽出 (XObject)" },
    description: {
      en: "Extract image XObjects and insert markdown image paths in place.",
      ja: "画像XObjectを抽出し、該当位置にMarkdown画像パスを挿入します。",
    },
  },
  {
    key: "detectTruncatedContent",
    label: { en: "Truncation diagnostics", ja: "省略診断" },
    description: {
      en: "Flag possible truncated text blocks.",
      ja: "途切れた可能性があるテキストを検出します。",
    },
  },
]

export const defaultOptions: ConverterOptionsState = {
  tableDetection: true,
  headingDetection: true,
  emphasisDetection: true,
  lineNormalization: true,
  cjkSpacingNormalization: true,
  extractImages: false,
  detectTruncatedContent: false,
}

export const uiText = {
  en: {
    title: "PDF to Markdown Converter",
    subtitle: "Convert PDF content with configurable parsing options and markdown preview.",
    poweredBy: "Powered by",
    mupdfJs: "MuPDF.js",
    language: "Language",
    inputTitle: "Input",
    inputDescription: "Upload a PDF and configure conversion behavior.",
    showOptions: "Show options",
    hideOptions: "Hide options",
    loadedPdf: "Loaded PDF",
    notLoaded: "No PDF loaded",
    dropTitle: "Drop PDF here",
    dropHint: "or click to select a file",
    autoApply: "Auto apply option changes",
    applyOptions: "Apply options",
    converting: "Converting...",
    outputTitle: "Output",
    outputDescription: "Switch between markdown, preview, and extracted images.",
    copyOutput: "Copy",
    copied: "Copied",
    download: "Download .md",
    copyFailed: "Copy failed. Try again.",
    markdownTab: "Markdown",
    previewTab: "Preview",
    imagesTab: "Images",
    markdownPlaceholder: "Converted markdown will appear here.",
    previewPlaceholder: "Converted markdown preview will appear here.",
    imagesPlaceholder: "Extracted images will appear here when image extraction is enabled.",
    imagePageLabel: "Page",
    imageDimensionsLabel: "Size",
    imageFileSizeLabel: "File size",
    downloadImage: "Download image",
    downloadImagesZip: "Download images (.zip)",
    creatingZip: "Creating ZIP...",
    imageDownloadFailed: "Failed to download images. Try again.",
    selectPdfError: "Please choose a PDF file.",
    readPdfError: "Failed to read PDF file.",
    convertError: "Failed to convert PDF.",
  },
  ja: {
    title: "PDF to Markdown Converter",
    subtitle: "PDFをMarkdownへ変換できます。",
    poweredBy: "Powered by",
    mupdfJs: "MuPDF.js",
    language: "言語",
    inputTitle: "入力",
    inputDescription: "PDFをアップロードし、変換オプションを設定します。",
    showOptions: "オプションを表示",
    hideOptions: "オプションを非表示",
    loadedPdf: "読み込み済みPDF",
    notLoaded: "PDF未読み込み",
    dropTitle: "ここにPDFをドロップ",
    dropHint: "またはクリックして選択",
    autoApply: "オプション変更を自動適用",
    applyOptions: "オプションを適用",
    converting: "変換中...",
    outputTitle: "出力",
    outputDescription: "Markdown・プレビュー・抽出画像を切り替えできます。",
    copyOutput: "コピー",
    copied: "コピー済み",
    download: ".md をダウンロード",
    copyFailed: "コピーに失敗しました。再試行してください。",
    markdownTab: "Markdown",
    previewTab: "プレビュー",
    imagesTab: "Images",
    markdownPlaceholder: "ここに変換結果のMarkdownが表示されます。",
    previewPlaceholder: "ここに変換結果のプレビューが表示されます。",
    imagesPlaceholder: "画像抽出が有効な場合、ここに抽出画像が表示されます。",
    imagePageLabel: "ページ",
    imageDimensionsLabel: "サイズ",
    imageFileSizeLabel: "ファイルサイズ",
    downloadImage: "画像をダウンロード",
    downloadImagesZip: "画像をZIPでダウンロード",
    creatingZip: "ZIPを作成中...",
    imageDownloadFailed: "画像のダウンロードに失敗しました。再試行してください。",
    selectPdfError: "PDFファイルを選択してください。",
    readPdfError: "PDFの読み込みに失敗しました。",
    convertError: "PDFの変換に失敗しました。",
  },
} as const

export type UiText = (typeof uiText)[Locale]

export function toCoreOption(options: ConverterOptionsState): Option {
  return {
    processing: {
      tableDetection: options.tableDetection,
      headingDetection: options.headingDetection,
      emphasisDetection: options.emphasisDetection,
      lineNormalization: options.lineNormalization,
      cjkSpacingNormalization: options.cjkSpacingNormalization,
      extractImages: options.extractImages,
    },
    diagnostics: {
      detectTruncatedContent: options.detectTruncatedContent,
    },
  }
}
