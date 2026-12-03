"use client";

import { useTranslation } from "react-i18next";
import { writingChangedSpan, writingCorrectionContext, type WritingCorrection } from "../lib/writing-correction-context";

export function WritingCorrectionDetail({ error, errors, content = "" }: {
  error: WritingCorrection;
  errors: WritingCorrection[];
  content?: string;
}) {
  const { i18n } = useTranslation();
  const vi = i18n.language.startsWith("vi");
  const context = writingCorrectionContext(content, error, errors);
  const original = context?.original || error.original;
  const corrected = context?.corrected || error.correction;
  const change = writingChangedSpan(original, corrected);
  const optional = error.type === "STYLE";
  return (
    <div className="min-w-0 space-y-3">
      <dl className="overflow-hidden rounded-lg border border-border text-sm leading-relaxed">
        <div className="bg-surface-subtle/50 px-3 py-2.5">
          <dt className="mb-1 text-xs font-medium text-text-secondary">{vi ? (context ? "Câu gốc" : "Trích đoạn gốc") : (context ? "Original sentence" : "Original excerpt")}</dt>
          <dd className="whitespace-pre-wrap break-words text-text-primary" lang="en">
            {original.slice(0, change.start)}
            {optional ? <span className="underline decoration-dotted underline-offset-4">{original.slice(change.start, change.oldEnd)}</span> : <del className="text-red-700 decoration-red-400 dark:text-red-300">{original.slice(change.start, change.oldEnd)}</del>}
            {original.slice(change.oldEnd)}
          </dd>
        </div>
        <div className="border-t border-border bg-emerald-50/50 px-3 py-2.5 dark:bg-emerald-950/20">
          <dt className="mb-1 text-xs font-medium text-emerald-800 dark:text-emerald-300">{vi ? (optional ? "Gợi ý viết lại · Tùy chọn" : context ? "Câu đã sửa" : "Cách sửa") : (optional ? "Suggested rewrite · Optional" : context ? "Corrected sentence" : "Correction")}</dt>
          <dd className="whitespace-pre-wrap break-words text-text-primary" lang="en">
            {corrected.slice(0, change.start)}<strong className="font-semibold text-emerald-800 dark:text-emerald-300">{corrected.slice(change.start, change.newEnd)}</strong>{corrected.slice(change.newEnd)}
          </dd>
        </div>
      </dl>
      {error.explanation && <div className="space-y-1">
        <p className="text-xs font-semibold text-text-primary">{vi ? (optional ? "Vì sao cách viết này phù hợp hơn?" : "Vì sao cần sửa?") : (optional ? "Why this wording fits better" : "Why this needs correcting")}</p>
        <p className="whitespace-pre-line text-sm leading-relaxed text-text-secondary">{error.explanation}</p>
      </div>}
    </div>
  );
}
