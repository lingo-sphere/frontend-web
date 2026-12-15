"use client";
import { useCourseSkillGrading } from "../hooks/use.course.skill.grading";
import { CourseSkillPromptContext } from "./course.skill.prompt.context";
import { courseTeacherGradingMessage, isCourseTeacherGrading } from "../lib/grading-status";
import type { CourseSkillProfile } from "../services/course.service";

import { useEffect, useState, useRef } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/button";
import { RichTextContent } from "@/components/rich.text.content";
import {
  courseService,
  type WritingSubmissionResponse,
} from "@/features/courses/services/course.service";
import {
  readSkillDraft,
  writeSkillDraft,
} from "@/features/practice/lib/skill-draft";
import { SkillEvaluationFeedback } from "@/features/practice/components/skill.evaluation.feedback";
import { AiGradingModal } from "@/features/practice/components/ai.grading.modal";
import { resolveMediaUrl } from "@/utils/media.utils";
import { toast } from "@/store/toast.store";
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export interface CourseWritingSubmitHandle {
  hasDraft: () => boolean
  submit: (options?: { silent?: boolean }) => Promise<WritingSubmissionResponse | null>
}

interface Props {
  courseId: string;
  sessionId: string | null;
  moduleId?: string;
  testType: string;
  prompt: string;
  fileUrl?: string;
  profile?: CourseSkillProfile;
  /** Thứ tự câu trong đề khi có nhiều câu cùng kỹ năng */
  taskIndex?: number;
  initialResult?: WritingSubmissionResponse;
  inputLocked?: boolean;
  /** Khi bật, chỉ lưu bài viết nháp và nộp cùng lúc khi học viên ấn Nộp toàn bộ bài thi */
  deferredSubmit?: boolean;
  onRegisterSubmitHandle?: (handle: CourseWritingSubmitHandle | null) => void;
  onDraftReadyChange?: (hasDraft: boolean) => void;
  onResult?: (result: WritingSubmissionResponse) => void;
}

export function TestRunnerWritingSection({
  courseId,
  sessionId,
  prompt,
  fileUrl,
  profile,
  taskIndex = 0,
  initialResult,
  inputLocked,
  deferredSubmit = false,
  onRegisterSubmitHandle,
  onDraftReadyChange,
  onResult,
}: Props) {
  useUiLanguage()
  const [text, setText] = useState(initialResult?.essay_text || "");
  const { result, processing, publishResult } = useCourseSkillGrading({
    courseId,
    sessionId,
    skill: "WRITING",
    taskIndex,
    initialResult,
    onResult,
  });
  const submitting = useRef(false);
  const mountedRef = useRef(true);
  const [busy, setBusy] = useState(false);
  const [silentBusy, setSilentBusy] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  const [sent, setSent] = useState(false);
  const [ready, setReady] = useState(false);
  const key = `course-writing:${sessionId}${taskIndex ? `:t${taskIndex}` : ""}`;
  const graded =
    result?.status === "AI_GRADED" || result?.status === "TEACHER_REVIEWED";
  const waitingForTeacher = isCourseTeacherGrading(result);
  const locked =
    busy ||
    processing ||
    sent ||
    !!result ||
    inputLocked ||
    !sessionId ||
    !ready;

  useEffect(() => {
    let active = true;
    if (!sessionId) return;
    readSkillDraft<{ text: string; sent?: boolean }>(key)
      .then((draft) => {
        if (active && draft) {
          setText(draft.text);
          setSent(!!draft.sent);
        }
      })
      .catch(() => toast.warning(tUi('Chưa khôi phục được bản nháp trên thiết bị.')))
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, [key, sessionId]);

  const changeText = (value: string) => {
    setText(value);
    writeSkillDraft(key, { text: value }).catch(() =>
      toast.warning(tUi('Chưa lưu được bản nháp. Hãy giữ trang này mở.')),
    );
  };

  const GLOBAL_MAX_WRITING_WORDS = 1000;
  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
  const minWords =
    typeof profile?.min_words === "number" && profile.min_words > 0
      ? profile.min_words
      : undefined;
  const maxWords =
    typeof profile?.max_words === "number" && profile.max_words > 0
      ? profile.max_words
      : undefined;
  const isBelowMinWords =
    minWords !== undefined && wordCount > 0 && wordCount < minWords;
  const isAboveRecommendedMaxWords = maxWords !== undefined && wordCount > maxWords;
  const isAboveGlobalMaxWords = wordCount > GLOBAL_MAX_WRITING_WORDS;

  const submit = async (options?: { silent?: boolean }): Promise<WritingSubmissionResponse | null> => {
    if (!sessionId || busy || processing || submitting.current) return result || null;
    if (isAboveGlobalMaxWords) {
      toast.error(
        tUi('Bài viết vượt quá giới hạn tối đa ({{v0}}/{{v1}} từ). Vui lòng rút gọn trước khi nộp.', { v0: wordCount, v1: GLOBAL_MAX_WRITING_WORDS }),
      );
      return null;
    }
    submitting.current = true;
    setBusy(true);
    setSilentBusy(Boolean(options?.silent));
    try {
      const essayText = text || result?.essay_text || "";
      const response = await courseService.submitWritingSubmission(courseId, {
        session_id: sessionId,
        task_index: taskIndex,
        essay_text: essayText,
      });
      if (mountedRef.current) {
        setSent(true);
        publishResult(response);
      }
      if (
        response.status === "AI_GRADED" ||
        response.status === "TEACHER_REVIEWED"
      ) {
        await writeSkillDraft(key, undefined).catch(() => {});
        if (!options?.silent) toast.success(tUi('Đã chấm bài viết thành công.'));
      } else {
        await writeSkillDraft(key, {
          text: response.essay_text || essayText,
          sent: true,
        }).catch(() => {});
        if (!options?.silent) {
          toast.info(
            ["PENDING", "PROCESSING"].includes(response.status)
              ? tUi('Đã nhận bài. Hệ thống đang chấm; bạn có thể tiếp tục phần thi khác.')
              : response.grading_error ||
                  tUi('Chưa chấm được bài viết. Nội dung đã được giữ để thử lại.'),
          );
        }
      }
      return response;
    } catch (error) {
      if (!result) {
        if (mountedRef.current) setSent(false);
        await writeSkillDraft(key, { text, sent: false }).catch(() => {});
      }
      toast.error(
        error instanceof Error
          ? error.message
          : tUi('Chưa chấm được bài viết. Bạn có thể thử lại.'),
      );
      return null;
    } finally {
      submitting.current = false;
      if (mountedRef.current) {
        setBusy(false);
        setSilentBusy(false);
      }
    }
  };

  const submitFnRef = useRef(submit);
  const registerHandleRef = useRef(onRegisterSubmitHandle);
  useEffect(() => {
    submitFnRef.current = submit;
    registerHandleRef.current = onRegisterSubmitHandle;
  });

  const isDraftReady = Boolean(text.trim().length > 0 && !isAboveGlobalMaxWords);
  useEffect(() => {
    onDraftReadyChange?.(isDraftReady);
  }, [isDraftReady, onDraftReadyChange]);

  useEffect(() => {
    registerHandleRef.current?.({
      hasDraft: () => Boolean(!sent && !result && text.trim().length > 0 && !isAboveGlobalMaxWords),
      submit: (opts) => submitFnRef.current(opts),
    });
  }, [sent, result, text, isAboveGlobalMaxWords]);

  useEffect(() => {
    return () => {
      registerHandleRef.current?.(null);
    };
  }, []);

  const resolvedFileUrl = fileUrl ? resolveMediaUrl(fileUrl) : "";
  const isImageAttachment =
    Boolean(resolvedFileUrl) &&
    /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(resolvedFileUrl);

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-border p-4">
        <p className="font-semibold">{tUi('Đề bài Writing')}</p>
        <RichTextContent html={prompt} className="mt-1.5 text-sm text-text-primary" />
        <CourseSkillPromptContext profile={profile} />
        {resolvedFileUrl && (
          <div className="mt-3 space-y-2">
            {isImageAttachment && (
              <div className="overflow-hidden rounded-xl border border-border bg-surface-subtle">
                <img
                  src={resolvedFileUrl}
                  alt={tUi('Hình minh họa đề bài Writing')}
                  className="max-h-80 w-full object-contain"
                />
              </div>
            )}
            <a
              className="inline-block text-sm font-medium text-primary underline"
              href={resolvedFileUrl}
              target="_blank"
              rel="noreferrer"
            >
              {tUi('Xem tài liệu đính kèm')}
            </a>
          </div>
        )}
      </div>
      {!graded && (
        <div className="space-y-3">
          <label className="block text-sm">
            {tUi('Nạp nội dung từ TXT hoặc Markdown')}
            <input
              disabled={locked}
              type="file"
              accept=".txt,.md,text/plain,text/markdown"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                if (!/\.(txt|md)$/i.test(file.name) || file.size > 100000) {
                  toast.error(
                    tUi('Chỉ nhận TXT/MD tối đa 100KB. Với PDF/DOCX, hãy sao chép nội dung vào khung viết.'),
                  );
                  return;
                }
                try {
                  const content = await file.text();
                  if (content.length > 20000) {
                    toast.error(
                      tUi('Nội dung tối đa 20.000 ký tự. Hãy rút gọn tệp trước khi nạp.'),
                    );
                    return;
                  }
                  changeText(content);
                } catch {
                  toast.error(tUi('Không đọc được nội dung tệp.'));
                }
              }}
            />
          </label>
          <p className="text-sm text-text-secondary">
            {tUi('Độ dài và cách đánh giá theo yêu cầu của từng đề. Nội dung được khóa khi nộp.')}
          </p>
          <textarea
            disabled={locked}
            value={text}
            maxLength={20000}
            onChange={(event) => changeText(event.target.value)}
            rows={12}
            className="w-full rounded-2xl border border-border bg-surface p-4 text-sm"
            placeholder={tUi('Nhập bài viết tiếng Anh…')}
          />
          <div className="space-y-1">
            <p className="text-sm font-medium text-text-primary tabular-nums">
              {wordCount} {tUi('từ')}
              {minWords !== undefined || maxWords !== undefined ? (
                <span className="ml-2 text-xs text-text-secondary">
                  (
                  {minWords !== undefined ? tUi('Tối thiểu {{v0}} từ', { v0: minWords }) : ""}
                  {minWords !== undefined && maxWords !== undefined ? " • " : ""}
                  {maxWords !== undefined ? tUi('Tối đa {{v0}} từ', { v0: maxWords }) : ""}
                  )
                </span>
              ) : null}
            </p>
            {isBelowMinWords && (
              <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                {tUi('Bài viết đang ngắn hơn mức tối thiểu (')}{wordCount}/{minWords} {tUi('từ). Bạn nên viết thêm ít nhất')} {(minWords || 0) - wordCount} {tUi('từ.')}
              </p>
            )}
            {isAboveGlobalMaxWords && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {tUi('Bài viết vượt quá giới hạn tối đa (')}{wordCount}/{GLOBAL_MAX_WRITING_WORDS} {tUi('từ). Vui lòng rút gọn trước khi nộp.')}
              </p>
            )}
            {!isAboveGlobalMaxWords && isAboveRecommendedMaxWords && (
              <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                {tUi('Bài viết dài hơn mức gợi ý (')}{wordCount}/{maxWords} {tUi('từ), bạn vẫn có thể nộp bình thường (giới hạn chung')} {GLOBAL_MAX_WRITING_WORDS} {tUi('từ).')}
              </p>
            )}
          </div>
          {result?.grading_error && !processing && (
            <p role="status" className="text-sm text-amber-700 dark:text-amber-300">
              {result.grading_error}
            </p>
          )}
          {deferredSubmit && !sent && !result && isDraftReady && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 size={13} />
              <span>{tUi('Đã soạn bài viết — sẽ nộp cùng toàn bộ bài thi')}</span>
            </div>
          )}
          {(!deferredSubmit || sent || result) && (
            <Button
              disabled={
                busy ||
                processing ||
                !sessionId ||
                !ready ||
                !text.trim() ||
                isAboveGlobalMaxWords ||
                (!!inputLocked && !sent && !result)
              }
              onClick={() => void submit()}
            >
              {waitingForTeacher
                ? tUi('Chờ giáo viên chấm bài nộp')
                : busy || processing
                  ? tUi('AI đang chấm bài viết…')
                  : sent || result
                    ? tUi('Thử chấm lại bài đã nộp')
                    : tUi('Nộp bài viết để AI chấm')}
            </Button>
          )}
        </div>
      )}
      {processing && (
        <p
          role="status"
          className="rounded-xl border border-border bg-surface-subtle p-3 text-sm"
        >
          {waitingForTeacher
            ? courseTeacherGradingMessage(result)
            : result?.grading_error ||
              tUi('Đã lưu bài nộp Writing. AI đang chấm và sẽ tự thử lại nếu dịch vụ gián đoạn. Điểm sẽ được cập nhật để tiếp tục tiến độ khóa học; giáo viên có thể xem lại sau.')}
        </p>
      )}
      {graded && (
        <div className="space-y-4 rounded-2xl border border-indigo-500 p-5">
          <p className="font-semibold">
            {tUi('Kết quả Writing:')} {result?.final_score ?? result?.ai_score}/100
          </p>
          <details className="rounded-xl border border-border p-3 text-sm">
            <summary className="cursor-pointer font-semibold">
              {tUi('Bài viết đã nộp')}
            </summary>
            <p className="mt-3 whitespace-pre-wrap">
              {result?.essay_text || text}
            </p>
          </details>
          <SkillEvaluationFeedback
            skill="WRITING"
            evaluation={
              result?.teacher_grading
                ? { ...result.ai_evaluation, ...result.teacher_grading }
                : result?.ai_evaluation
            }
          />
          {result?.teacher_feedback && (
            <p className="text-sm">{result.teacher_feedback}</p>
          )}
        </div>
      )}
      <AiGradingModal
        isOpen={busy && !silentBusy}
        isVietnamese
        skill="WRITING"
      />
    </section>
  );
}
