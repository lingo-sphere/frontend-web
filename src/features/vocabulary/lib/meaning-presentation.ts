interface MeaningText {
  definition_vi?: string;
  definition_en?: string;
  short_meaning_vi?: string;
}

const comparable = (text: string) =>
  text
    .trim()
    .replace(/[.!?]+$/, "")
    .replace(/\s+/g, " ")
    .toLocaleLowerCase();

/** Older API responses repeat Vietnamese in definition_en and embed usage in it. */
export function getMeaningPresentation(
  meaning: MeaningText,
  fallbackPatterns: string[] = [],
) {
  const full =
    meaning.definition_vi?.trim() ||
    meaning.short_meaning_vi?.trim() ||
    meaning.definition_en?.trim() ||
    "";
  const [definition, ...usage] = full.split(/\s*Cấu trúc:\s*/i);
  const inlinePatterns = usage
    .join(" ")
    .replace(/\.$/, "")
    .split(";")
    .map((text) => text.trim())
    .filter(Boolean);
  const english = meaning.definition_en?.trim() || "";
  const repeated = [full, definition, meaning.short_meaning_vi || ""].some(
    (text) => comparable(text) === comparable(english),
  );

  return {
    definition: definition.trim(),
    english: repeated ? "" : english,
    patterns: [
      ...new Set(inlinePatterns.length ? inlinePatterns : fallbackPatterns),
    ],
  };
}
