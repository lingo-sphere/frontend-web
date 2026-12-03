import { resolvePracticeDifficulty, practiceDifficultyLabel, PRACTICE_DIFFICULTY_COLORS } from '@/features/practice/lib/practice-difficulty'
// Component giao diện React WritingExerciseDetail cho học viên
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, BookOpen, Lightbulb } from "lucide-react";
import { Card, CardContent } from "@/components/card";
import { Button } from "@/components/button";
import type { WritingExercise } from "@/features/practice/types/writing";
import { resolveMediaUrlAsync } from "@/utils/media.utils";
import { resolveWritingPromptBlocks } from "@/features/practice/lib/writing-prompt-display";
import { WritingHintsAccordion } from "@/features/practice/components/writing.hints.accordion";

interface WritingExerciseDetailProps {
  exercise: WritingExercise;
  onBack: () => void;
  onStart: (timeSeconds: number) => void;
}

export function WritingExerciseDetail({
  exercise,
  onBack,
  onStart,
}: WritingExerciseDetailProps) {
  const { i18n } = useTranslation();
  const isVietnamese = i18n.language === "vi";
  const [imageUrl, setImageUrl] = useState<string>("");

  useEffect(() => {
    let isMounted = true;
    const mediaId = exercise.prompt_image_id || exercise.media_id;
    if (!mediaId) {
      setImageUrl("");
      return;
    }

    resolveMediaUrlAsync(mediaId)
      .then((url) => {
        if (isMounted) setImageUrl(url);
      })
      .catch((err) => {
        console.error("[WritingExerciseDetail] Error resolving media:", err);
      });

    return () => {
      isMounted = false;
    };
  }, [exercise.prompt_image_id, exercise.media_id]);

  const difficulty = resolvePracticeDifficulty(exercise.difficulty_level, exercise.writing_level, exercise.cefr_level)

  const mainTitle =
    isVietnamese && exercise.title_vi ? exercise.title_vi : exercise.title;
  const subTitle =
    isVietnamese && exercise.title_vi
      ? exercise.title
      : exercise.title_vi || null;

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      <button
        onClick={onBack}
        className="mb-6 flex items-center gap-2 text-[14px] text-text-secondary hover:text-primary"
      >
        <ArrowLeft size={18} />
        {isVietnamese ? "Quay lại" : "Back"}
      </button>

      <div className="mb-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-[24px] font-bold text-text-primary">
              {mainTitle}
            </h1>
            {subTitle && (
              <p className="mt-1 text-[14px] text-text-secondary">{subTitle}</p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span
              className={`whitespace-nowrap rounded-full px-3 py-1 text-[12px] font-medium ${
                PRACTICE_DIFFICULTY_COLORS[difficulty]
              }`}
            >
              {practiceDifficultyLabel(difficulty, isVietnamese)} · {exercise.cefr_level}
            </span>
          </div>
        </div>
      </div>

      {imageUrl && (
        <Card className="mb-6 overflow-hidden dashboard-card">
          <CardContent className="p-0 flex items-center justify-center bg-surface-subtle">
            <img
              src={imageUrl}
              alt={exercise.title}
              className="w-full h-auto max-h-[480px] object-contain"
              loading="lazy"
            />
          </CardContent>
        </Card>
      )}

      {exercise.description &&
        exercise.description.trim() &&
        exercise.description !== exercise.instructions && (
          <Card className="mb-6 dashboard-card">
            <CardContent className="p-4">
              <p className="text-[14px] text-text-primary">
                {exercise.description_vi || exercise.description}
              </p>
            </CardContent>
          </Card>
        )}

      <Card className="mb-6 dashboard-card">
        <CardContent className="p-6">
          <h2 className="mb-4 text-[16px] font-semibold text-text-primary">
            {isVietnamese ? "Yêu cầu bài tập" : "Exercise requirements"}
          </h2>

          {(() => {
            const { sourceText, sourceTextVi, promptEn, promptVi } = resolveWritingPromptBlocks(exercise);
            return (
              <>
                {sourceText && (
                  <section className="mb-6 rounded-lg bg-surface-subtle p-4">
                    <h2 className="mb-2 text-[13px] font-semibold uppercase text-text-tertiary">
                      {exercise.exercise_type === "WRITE_EMAIL"
                        ? isVietnamese
                          ? "Email nguồn"
                          : "Original email"
                        : isVietnamese
                        ? "Văn bản nguồn"
                        : "Source text"}
                    </h2>
                    <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-text-primary">
                      {sourceText}
                    </p>
                    {isVietnamese && sourceTextVi && (
                      <p className="mt-2 whitespace-pre-wrap text-[14px] italic text-text-secondary">
                        {sourceTextVi}
                      </p>
                    )}
                  </section>
                )}

                {promptEn && (
                  <div className="mb-6">
                    <p className="mb-2.5 text-[12px] font-semibold uppercase tracking-wider text-text-tertiary">
                      {isVietnamese ? "Câu/Đề bài" : "Prompt/Question"}
                    </p>
                    <div className="rounded-xl border border-border/70 bg-surface-subtle/70 p-4">
                      <p className="whitespace-pre-wrap text-[15px] font-medium leading-relaxed text-text-primary">
                        {promptEn}
                      </p>
                      {promptVi && (
                        <p className="mt-3 border-t border-border/60 pt-3 whitespace-pre-wrap text-[13px] leading-relaxed text-text-secondary">
                          {promptVi}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </>
            );
          })()}

          {(exercise.instruction_vi || exercise.instruction_en || exercise.instructions) && (
            <div className="mb-6">
              <p className="mb-2 text-[12px] font-medium uppercase text-text-tertiary">
                {isVietnamese ? "Hướng dẫn" : "Instructions"}
              </p>
              <p className="whitespace-pre-wrap text-[14px] text-text-secondary">
                {isVietnamese
                  ? exercise.instruction_vi || exercise.instructions || exercise.instruction_en
                  : exercise.instruction_en || exercise.instructions || exercise.instruction_vi}
              </p>
            </div>
          )}

          <div className="mb-6 space-y-2">
            <p className="text-[12px] font-medium uppercase text-text-tertiary">
              {isVietnamese ? "Yêu cầu" : "Requirements"}
            </p>
            <ul className="space-y-2">
              {exercise.min_words && exercise.max_words ? (
                <li className="flex items-center gap-2 text-[14px] text-text-secondary">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[11px] font-medium text-primary">
                    ✓
                  </span>
                  {isVietnamese ? "Số từ:" : "Word count:"} {exercise.min_words}
                  –{exercise.max_words} {isVietnamese ? "từ" : "words"}
                </li>
              ) : (
                <>
                  {exercise.min_words && (
                    <li className="flex items-center gap-2 text-[14px] text-text-secondary">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[11px] font-medium text-primary">
                        ✓
                      </span>
                      {isVietnamese ? "Tối thiểu:" : "Min:"} {exercise.min_words}{" "}
                      {isVietnamese ? "từ" : "words"}
                    </li>
                  )}
                  {exercise.max_words && (
                    <li className="flex items-center gap-2 text-[14px] text-text-secondary">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[11px] font-medium text-primary">
                        ✓
                      </span>
                      {isVietnamese ? "Tối đa:" : "Max:"} {exercise.max_words}{" "}
                      {isVietnamese ? "từ" : "words"}
                    </li>
                  )}
                </>
              )}
              {exercise.task_requirements?.map((req, idx) => (
                <li key={idx} className="flex items-start gap-2 text-[14px] text-text-secondary">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-medium text-primary">
                    ✓
                  </span>
                  <span>{req}</span>
                </li>
              ))}
              {exercise.keywords && exercise.keywords.length > 0 && (
                <li className="flex items-center gap-2 text-[14px] text-text-secondary">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[11px] font-medium text-primary">
                    ✓
                  </span>
                  {isVietnamese ? "Sử dụng các từ khóa:" : "Use keywords:"}{" "}
                  {exercise.keywords.join(", ")}
                </li>
              )}
              {exercise.exercise_type === "PARAPHRASING" && (
                <>
                  <li className="flex items-center gap-2 text-[14px] text-text-secondary">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[11px] font-medium text-primary">
                      ✓
                    </span>
                    {isVietnamese
                      ? "Giữ nguyên nghĩa của câu gốc"
                      : "Keep the original meaning"}
                  </li>
                  <li className="flex items-center gap-2 text-[14px] text-text-secondary">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[11px] font-medium text-primary">
                      ✓
                    </span>
                    {isVietnamese
                      ? "Sử dụng cách diễn đạt của riêng bạn"
                      : "Use your own expressions"}
                  </li>
                </>
              )}
            </ul>
          </div>

          {exercise.keywords &&
            exercise.keywords.filter((k) => k && k.trim()).length > 0 && (
              <div className="mb-6">
                <p className="mb-3 text-[12px] font-medium uppercase text-text-tertiary">
                  <BookOpen className="mr-1 inline h-4 w-4" />
                  {isVietnamese ? "Từ khóa cần có" : "Required keywords"}
                </p>
                <div className="flex flex-wrap gap-2">
                  {exercise.keywords
                    .filter((k) => k && k.trim())
                    .map((keyword, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-[13px] font-medium text-primary"
                      >
                        {keyword}
                      </span>
                    ))}
                </div>
              </div>
            )}

          <WritingHintsAccordion exercise={exercise} vi={isVietnamese} className="mb-2" />
        </CardContent>
      </Card>

      <div className="mb-8 flex justify-between">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft size={16} className="mr-2" />
          {isVietnamese ? "Quay lại" : "Back"}
        </Button>
        <Button
          className="bg-primary hover:bg-primary-hover"
          onClick={() => onStart((exercise.estimated_minutes || 10) * 60)}
        >
          {isVietnamese ? "Bắt đầu viết" : "Start Writing"}
          <ArrowLeft size={16} className="ml-2 rotate-180" />
        </Button>
      </div>
    </main>
  );
}
