import type { Option, ResolvedOption } from "./types";

function resolveOptions(option: Option | undefined): ResolvedOption {
  return {
    processing: {
      tableDetection: option?.processing?.tableDetection ?? true,
      headingDetection: option?.processing?.headingDetection ?? true,
      emphasisDetection: option?.processing?.emphasisDetection ?? true,
      lineNormalization: option?.processing?.lineNormalization ?? true,
      cjkSpacingNormalization: option?.processing?.cjkSpacingNormalization ?? true,
      extractImages: option?.processing?.extractImages ?? false,
    },
    diagnostics: {
      detectTruncatedContent: option?.diagnostics?.detectTruncatedContent ?? false,
      onDiagnostic: option?.diagnostics?.onDiagnostic,
    },
  };
}

export { resolveOptions };
