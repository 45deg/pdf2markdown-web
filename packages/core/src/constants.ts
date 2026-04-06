const CJK_NEIGHBOR_CHAR_CLASS =
  "[\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}\\p{Script=Hangul}々〇〆ヶー0-9０-９Ａ-Ｚａ-ｚ、。・：；！？（）［］｛｝「」『』【】〜～―…％＋－／．，]";

const CJK_NEIGHBOR_SPACE_REGEX = new RegExp(
  `(${CJK_NEIGHBOR_CHAR_CLASS})\\s+(?=${CJK_NEIGHBOR_CHAR_CLASS})`,
  "gu",
);

const CJK_TOKEN_REGEX = new RegExp(`^${CJK_NEIGHBOR_CHAR_CLASS}+$`, "u");
const TERMINAL_PUNCTUATION_REGEX = /[。．.!?！？:：;；)\]｝〉》」』】】]$/u;
const TEXT_ENDING_REGEX =
  /[\p{L}\p{N}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]$/u;

export {
  CJK_NEIGHBOR_SPACE_REGEX,
  CJK_TOKEN_REGEX,
  TERMINAL_PUNCTUATION_REGEX,
  TEXT_ENDING_REGEX,
};

