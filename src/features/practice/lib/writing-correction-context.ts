import type { GrammarError } from "../types/writing";

export type WritingCorrection = Pick<GrammarError, "type" | "original" | "correction" | "explanation"> &
  Partial<Pick<GrammarError, "position" | "locations">>;

function locate(content: string, error: WritingCorrection) {
  const position = error.position || (error.locations?.length === 1 ? error.locations[0] : undefined);
  if (position && content.slice(position.start, position.end) === error.original) return position;
  const start = content.indexOf(error.original);
  if (!error.original || start < 0 || content.indexOf(error.original, start + 1) >= 0) return null;
  return { start, end: start + error.original.length };
}

/** Derive context only from exact, unambiguous evidence in the saved submission. */
export function writingCorrectionContext(content: string, error: WritingCorrection, errors: WritingCorrection[]) {
  const focus = locate(content, error);
  if (!focus || /\s\/\s/.test(error.correction)) return null;
  // Intl handles abbreviations, decimals and punctuation better than splitting on periods.
  const segments = Array.from(new Intl.Segmenter("en", { granularity: "sentence" }).segment(content));
  const first = segments.find(row => focus.start >= row.index && focus.start < row.index + row.segment.length);
  const last = segments.find(row => focus.end > row.index && focus.end <= row.index + row.segment.length);
  if (!first || !last) return null;
  const start = first.index, end = last.index + last.segment.length;
  const edits = errors.flatMap(candidate => {
    if (candidate !== error && candidate.type === "STYLE") return [];
    const location = locate(content, candidate);
    if (!location || location.start < start || location.end > end) return [];
    if (/\s\/\s/.test(candidate.correction)) return [];
    return [{ ...location, replacement: candidate.correction }];
  }).sort((a, b) => a.start - b.start);
  const unique = edits.filter((edit, index) => !edits.slice(0, index).some(other =>
    other.start === edit.start && other.end === edit.end && other.replacement === edit.replacement));
  // Conflicting overlapping edits cannot safely be merged into a reference sentence.
  if (unique.some((edit, index) => index > 0 && edit.start < unique[index - 1].end)) return null;
  let corrected = content.slice(start, end);
  for (const edit of [...unique].reverse()) {
    corrected = corrected.slice(0, edit.start - start) + edit.replacement + corrected.slice(edit.end - start);
  }
  return { original: content.slice(start, end).trim(), corrected: corrected.trim() };
}

/** Preserve unchanged context; only the changed middle receives visual emphasis. */
export function writingChangedSpan(original: string, corrected: string) {
  let start = 0, oldEnd = original.length, newEnd = corrected.length;
  while (start < oldEnd && start < newEnd && original[start] === corrected[start]) start++;
  while (oldEnd > start && newEnd > start && original[oldEnd - 1] === corrected[newEnd - 1]) { oldEnd--; newEnd--; }
  // Expand to word boundaries so an inflection such as allow → allows stays readable.
  while (start > 0 && /[\p{L}\p{N}']/u.test(original[start - 1])) start--;
  while (oldEnd > start && oldEnd < original.length && /[\p{L}\p{N}']/u.test(original[oldEnd - 1]) && /[\p{L}\p{N}']/u.test(original[oldEnd])) oldEnd++;
  while (newEnd > start && newEnd < corrected.length && /[\p{L}\p{N}']/u.test(corrected[newEnd - 1]) && /[\p{L}\p{N}']/u.test(corrected[newEnd])) newEnd++;
  return { start, oldEnd, newEnd };
}
