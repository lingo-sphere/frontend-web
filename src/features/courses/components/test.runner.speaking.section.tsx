"use client";
import { useCourseSkillGrading } from "../hooks/use.course.skill.grading";
import { CourseSkillPromptContext } from "./course.skill.prompt.context";
import { courseTeacherGradingMessage, isCourseTeacherGrading } from "../lib/grading-status";
import type { CourseSkillProfile } from "../services/course.service";
// Giao diện ghi âm và nộp bài thi nói trong khóa học.

import { useEffect, useState, useRef, useCallback } from "react";
import { Button } from "@/components/button";
import { RichTextContent } from "@/components/rich.text.content";
import { CustomAudioPlayer } from "@/components/custom.audio.player";
import { Mic, Square, RotateCcw, Clock, Play, CheckCircle2 } from "lucide-react";
import { useSpeakingRecorder } from "@/features/practice/hooks/use.speaking.recorder";
import {
  courseService,
  type SpeakingSubmissionResponse,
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

type SpeakingSkillProfile = CourseSkillProfile & {
  prep_time_seconds?: number;
  response_time_seconds?: number;
};

type SpeakingPhase = "PREP" | "READY" | "RECORDING" | "RECORDED";

const formatCountdown = (seconds: number) => {
  const safe = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

export interface CourseSpeakingSubmitHandle {
  hasDraft: () => boolean
  submit: (options?: { silent?: boolean }) => Promise<SpeakingSubmissionResponse | null>
}

interface Props {
  courseId: string;
  sessionId: string | null;
  moduleId?: string;
  testType: string;
  prompt?: string;
  fileUrl?: string;
  profile?: SpeakingSkillProfile;
  /** Thứ tự câu trong đề khi có nhiều câu cùng kỹ năng */
  taskIndex?: number;
  initialResult?: SpeakingSubmissionResponse;
  inputLocked?: boolean;
  isActive?: boolean;
  /** Khi bật, chỉ lưu bản ghi âm nháp và nộp cùng lúc khi học viên ấn Nộp toàn bộ bài thi */
  deferredSubmit?: boolean;
  onRegisterSubmitHandle?: (handle: CourseSpeakingSubmitHandle | null) => void;
  onDraftReadyChange?: (hasDraft: boolean) => void;
  onResult?: (result: SpeakingSubmissionResponse) => void;
}

export function TestRunnerSpeakingSection({
  courseId,
  sessionId,
  prompt,
  fileUrl,
  profile,
  taskIndex = 0,
  initialResult,
  inputLocked,
  isActive = true,
  deferredSubmit = false,
  onRegisterSubmitHandle,
  onDraftReadyChange,
  onResult,
}: Props) {
  useUiLanguage()
  const recorder = useSpeakingRecorder();
  const { isRecording, stopRecording, setAudioFile, startRecording } = recorder;
  const restoreAudioFile = useRef(setAudioFile);
  useEffect(() => {
    restoreAudioFile.current = setAudioFile;
  }, [setAudioFile]);
  const { result, processing, publishResult } = useCourseSkillGrading({
    courseId,
    sessionId,
    skill: "SPEAKING",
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
  const [frozenAudio, setFrozenAudio] = useState<string | null>(null);
  const [audioSegment, setAudioSegment] = useState<{
    offset: number;
    end?: number;
    take: number;
  }>();

  const prepTotalSeconds =
    typeof profile?.prep_time_seconds === "number" && profile.prep_time_seconds > 0
      ? Math.round(profile.prep_time_seconds)
      : 30;
  const responseTotalSeconds =
    typeof profile?.response_time_seconds === "number" &&
    profile.response_time_seconds > 0
      ? Math.round(profile.response_time_seconds)
      : 60;

  const [phase, setPhase] = useState<SpeakingPhase>("PREP");
  const [prepRemaining, setPrepRemaining] = useState<number>(prepTotalSeconds);
  const [responseRemaining, setResponseRemaining] =
    useState<number>(responseTotalSeconds);
  const [prepExpiredFallback, setPrepExpiredFallback] = useState(false);

  const prepDeadlineRef = useRef<number | null>(null);
  const prepStartedRef = useRef(false);
  const responseDeadlineRef = useRef<number | null>(null);
  const responseAutoStoppedRef = useRef(false);
  const isRecordingRef = useRef(isRecording);
  const inputLockedRef = useRef(Boolean(inputLocked));
  const startRecordingRef = useRef(startRecording);
  const stopRecordingRef = useRef(stopRecording);

  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);
  useEffect(() => {
    inputLockedRef.current = Boolean(inputLocked);
  }, [inputLocked]);
  useEffect(() => {
    startRecordingRef.current = startRecording;
  }, [startRecording]);
  useEffect(() => {
    stopRecordingRef.current = stopRecording;
  }, [stopRecording]);

  const key = `course-speaking:${sessionId}${taskIndex ? `:t${taskIndex}` : ""}`;
  const graded =
    result?.status === "AI_GRADED" || result?.status === "TEACHER_REVIEWED";
  const waitingForTeacher = isCourseTeacherGrading(result);
  const hasAudio = Boolean(
    recorder.recordedBlob ||
      recorder.recordedUrl ||
      frozenAudio ||
      result?.audio_url,
  );
  const hasSubmitted = sent || !!result;
  const locked =
    busy ||
    processing ||
    sent ||
    !!result ||
    inputLocked ||
    !sessionId ||
    !ready;

  useEffect(() => {
    if (inputLocked) {
      prepDeadlineRef.current = null;
      responseDeadlineRef.current = null;
    }
    if ((!isActive || inputLocked) && isRecording) stopRecording();
  }, [isActive, inputLocked, isRecording, stopRecording]);

  useEffect(() => {
    if (!prepStartedRef.current) {
      setPrepRemaining(prepTotalSeconds);
    }
  }, [prepTotalSeconds]);

  useEffect(() => {
    if (!isRecording) {
      setResponseRemaining(responseTotalSeconds);
    }
  }, [responseTotalSeconds, isRecording]);

  useEffect(() => {
    let active = true;
    if (!sessionId) return;
    readSkillDraft<{ blob?: Blob; audio?: string; sent?: boolean }>(key)
      .then((draft) => {
        if (!active) return;
        if (draft?.blob)
          restoreAudioFile.current(
            new File([draft.blob], "speaking.webm", { type: draft.blob.type }),
          );
        setFrozenAudio(draft?.audio || null);
        setSent(!!draft?.sent);
      })
      .catch(() =>
        toast.warning(
          tUi('Trình duyệt chưa lưu được bản nháp âm thanh. Hãy giữ trang này mở.'),
        ),
      )
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, [key, sessionId]);

  useEffect(() => {
    if (ready && recorder.recordedBlob && !sent)
      writeSkillDraft(key, { blob: recorder.recordedBlob }).catch(() =>
        toast.warning(tUi('Chưa lưu được bản nháp âm thanh trên thiết bị.')),
      );
  }, [ready, recorder.recordedBlob, sent, key]);

  // Synchronize Speaking phase with recorder & submission state
  useEffect(() => {
    if (isRecording) {
      setPhase("RECORDING");
      setPrepExpiredFallback(false);
      return;
    }
    if (hasSubmitted || hasAudio) {
      setPhase("RECORDED");
      return;
    }
    if (phase === "RECORDING") {
      // Allow MediaRecorder.onstop a brief moment to emit recordedBlob; fall back to READY if empty.
      const fallbackTimer = window.setTimeout(() => {
        if (!isRecordingRef.current) {
          setPhase("READY");
        }
      }, 400);
      return () => window.clearTimeout(fallbackTimer);
    }
  }, [isRecording, hasSubmitted, hasAudio, phase]);

  // ETS Speaking PREP phase wall-clock countdown (only starts once isActive is true)
  useEffect(() => {
    if (
      !ready ||
      !isActive ||
      graded ||
      hasSubmitted ||
      hasAudio ||
      inputLocked ||
      phase !== "PREP"
    ) {
      return;
    }

    if (!prepStartedRef.current) {
      prepStartedRef.current = true;
      prepDeadlineRef.current = Date.now() + prepTotalSeconds * 1000;
      setPrepRemaining(prepTotalSeconds);
    }

    let cancelled = false;
    let autoStarted = false;
    let fallbackTimer: number | null = null;

    const triggerAutoStart = async () => {
      if (autoStarted || cancelled || inputLockedRef.current) return;
      autoStarted = true;
      prepDeadlineRef.current = null;
      await startRecordingRef.current();
      fallbackTimer = window.setTimeout(() => {
        if (cancelled) return;
        if (!isRecordingRef.current) {
          setPrepExpiredFallback(true);
          setPhase("READY");
        }
      }, 150);
    };

    const tickPrep = () => {
      const deadline = prepDeadlineRef.current;
      if (deadline === null) return;
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setPrepRemaining((prev) => (prev === remaining ? prev : remaining));
      if (remaining <= 0) {
        void triggerAutoStart();
      }
    };

    tickPrep();
    const interval = window.setInterval(tickPrep, 250);
    const handleFocus = () => tickPrep();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") tickPrep();
    };
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [
    ready,
    isActive,
    graded,
    hasSubmitted,
    hasAudio,
    inputLocked,
    phase,
    prepTotalSeconds,
  ]);

  // ETS Speaking RECORDING phase wall-clock response countdown
  useEffect(() => {
    if (!isRecording) {
      responseDeadlineRef.current = null;
      responseAutoStoppedRef.current = false;
      return;
    }

    responseDeadlineRef.current = Date.now() + responseTotalSeconds * 1000;
    responseAutoStoppedRef.current = false;
    setResponseRemaining(responseTotalSeconds);

    const tickResponse = () => {
      const deadline = responseDeadlineRef.current;
      if (deadline === null) return;
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setResponseRemaining((prev) => (prev === remaining ? prev : remaining));
      if (remaining <= 0 && !responseAutoStoppedRef.current) {
        responseAutoStoppedRef.current = true;
        stopRecordingRef.current();
        toast.info(tUi('Hết thời gian trả lời! Bản thu âm của bạn đã được tự động lưu.'));
      }
    };

    tickResponse();
    const interval = window.setInterval(tickResponse, 250);
    const handleFocus = () => tickResponse();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") tickResponse();
    };
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [isRecording, responseTotalSeconds]);

  const handleStartSpeakingNow = useCallback(async () => {
    if (locked) return;
    prepStartedRef.current = true;
    prepDeadlineRef.current = null;
    setPrepRemaining(0);
    setPrepExpiredFallback(false);
    await startRecordingRef.current();
    window.setTimeout(() => {
      if (!isRecordingRef.current) {
        setPhase("READY");
      }
    }, 150);
  }, [locked]);

  const handleCancelRecording = useCallback(() => {
    recorder.resetRecording();
    prepStartedRef.current = true;
    prepDeadlineRef.current = null;
    setPrepExpiredFallback(false);
    setPhase("READY");
  }, [recorder]);

  const handleReRecord = useCallback(async () => {
    if (locked) return;
    recorder.resetRecording();
    setFrozenAudio(null);
    await writeSkillDraft(key, undefined).catch(() => {});
    prepStartedRef.current = true;
    prepDeadlineRef.current = null;
    setPrepExpiredFallback(false);
    setPhase("READY");
    await startRecordingRef.current();
  }, [locked, recorder, key]);

  const submit = async (options?: { silent?: boolean }): Promise<SpeakingSubmissionResponse | null> => {
    if (!sessionId || busy || processing || submitting.current) return result || null;
    submitting.current = true;
    setBusy(true);
    setSilentBusy(Boolean(options?.silent));
    try {
      if (recorder.recordedBlob && recorder.recordedBlob.size > 8 * 1024 * 1024)
        throw new Error(tUi('Bản ghi âm tối đa 8MB. Hãy thu lại bản ngắn hơn.'));
      let audio = frozenAudio || result?.audio_url;
      if (!audio && recorder.recordedBlob)
        audio = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error(tUi('Không đọc được bản ghi âm')));
          reader.readAsDataURL(recorder.recordedBlob!);
        });
      if (!audio)
        throw new Error(
          tUi('Vui lòng ghi âm hoặc chọn tệp âm thanh trước khi nộp.'),
        );
      const response = await courseService.submitSpeakingSubmission(courseId, {
        session_id: sessionId,
        task_index: taskIndex,
        audio_url: audio,
        audio_mime_type: recorder.recordedBlob?.type || undefined,
      });
      const persistedAudio = response.audio_url || audio;
      if (mountedRef.current) {
        setFrozenAudio(persistedAudio);
        setSent(true);
        publishResult(response);
      }
      if (
        response.status === "AI_GRADED" ||
        response.status === "TEACHER_REVIEWED"
      ) {
        await writeSkillDraft(key, undefined).catch(() => {});
        if (!options?.silent) toast.success(tUi('Đã chấm bài nói thành công.'));
      } else {
        await writeSkillDraft(key, {
          blob: recorder.recordedBlob ?? undefined,
          audio: persistedAudio,
          sent: true,
        }).catch(() => {});
        if (!options?.silent) {
          toast.info(
            ["PENDING", "PROCESSING"].includes(response.status)
              ? tUi('Đã nhận bài. Hệ thống đang chấm; bạn có thể tiếp tục phần thi khác.')
              : response.grading_error ||
                  tUi('Chưa chấm được bài nói. Bài chưa được ghi nhận điểm; bạn có thể thử chấm lại.'),
          );
        }
      }
      return response;
    } catch (error) {
      if (!result) {
        if (mountedRef.current) setSent(false);
        await writeSkillDraft(key, {
          blob: recorder.recordedBlob ?? undefined,
          sent: false,
        }).catch(() => {});
      }
      toast.error(
        error instanceof Error
          ? error.message
          : tUi('Chưa chấm được bài nói. Hãy thử lại với bản ghi âm hiện tại.'),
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

  const isDraftReady = Boolean(!recorder.isRecording && hasAudio);
  useEffect(() => {
    onDraftReadyChange?.(isDraftReady);
  }, [isDraftReady, onDraftReadyChange]);

  useEffect(() => {
    registerHandleRef.current?.({
      hasDraft: () => Boolean(!sent && !result && !recorder.isRecording && (recorder.recordedBlob || frozenAudio)),
      submit: (opts) => submitFnRef.current(opts),
    });
  }, [sent, result, recorder.isRecording, recorder.recordedBlob, frozenAudio]);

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
        <p className="font-semibold">{tUi('Đề bài Speaking')}</p>
        <RichTextContent html={prompt} className="mt-1.5 text-sm text-text-primary" />
        <CourseSkillPromptContext profile={profile} />
        {resolvedFileUrl && (
          <div className="mt-3 space-y-2">
            {isImageAttachment && (
              <div className="overflow-hidden rounded-xl border border-border bg-surface-subtle">
                <img
                  src={resolvedFileUrl}
                  alt={tUi('Hình minh họa đề bài Speaking')}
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
      <p className="text-sm text-text-secondary">
        {waitingForTeacher
          ? courseTeacherGradingMessage(result)
          : tUi('AI đánh giá trực tiếp bản ghi âm theo dạng bài. Nội dung được khóa khi nộp; hệ thống sẽ tự chờ và thử lại nếu dịch vụ chấm gián đoạn.')}
      </p>
      {!graded && (
        <div className="space-y-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
          {recorder.isRecording ? (
            (() => {
              const isCritical = responseRemaining <= 10;
              const isWarning = responseRemaining > 10 && responseRemaining <= 15;
              const progressPct = Math.max(
                0,
                Math.min(100, (responseRemaining / responseTotalSeconds) * 100),
              );
              return (
                <div className="relative p-5 rounded-xl bg-gradient-to-br from-neutral-900 via-neutral-950 to-neutral-900 text-white overflow-hidden space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                      className={`flex items-center gap-2 px-2.5 py-1 rounded-full border text-xs font-bold tracking-wider ${
                        isCritical
                          ? "bg-rose-500/20 border-rose-500/40 text-rose-300"
                          : isWarning
                            ? "bg-amber-500/20 border-amber-500/40 text-amber-300"
                            : "bg-indigo-500/15 border-indigo-500/30 text-indigo-400"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full animate-ping inline-block ${
                          isCritical
                            ? "bg-rose-500"
                            : isWarning
                              ? "bg-amber-400"
                              : "bg-indigo-500"
                        }`}
                      />
                      <span>{tUi('ĐANG GHI ÂM')}</span>
                    </div>
                    <div
                      className={`font-mono text-sm sm:text-base font-bold tabular-nums ${
                        isCritical
                          ? "text-rose-400 animate-pulse"
                          : isWarning
                            ? "text-amber-400"
                            : "text-indigo-400"
                      }`}
                    >
                      {tUi('Thời gian trả lời còn lại:')} {formatCountdown(responseRemaining)}
                    </div>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${
                        isCritical
                          ? "bg-rose-500"
                          : isWarning
                            ? "bg-amber-400"
                            : "bg-indigo-500"
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-center gap-1.5 h-12">
                    {[18, 36, 60, 80, 100, 75, 90, 65, 85, 50, 70, 40, 25].map(
                      (base, idx) => {
                        const dynamicHeight = Math.max(
                          15,
                          Math.min(
                            100,
                            Math.round(
                              base * 0.35 + (recorder.micVolume / 100) * base * 0.8,
                            ),
                          ),
                        );
                        return (
                          <span
                            key={idx}
                            style={{ height: `${dynamicHeight}%` }}
                            className={`w-1.5 rounded-full transition-all duration-75 ease-out ${
                              isCritical
                                ? "bg-gradient-to-t from-rose-600 via-rose-400 to-rose-200 shadow-[0_0_8px_rgba(244,63,94,0.45)]"
                                : isWarning
                                  ? "bg-gradient-to-t from-amber-600 via-amber-400 to-amber-200 shadow-[0_0_8px_rgba(245,158,11,0.45)]"
                                  : "bg-gradient-to-t from-indigo-600 via-indigo-400 to-blue-200 shadow-[0_0_8px_rgba(79,70,229,0.4)]"
                            }`}
                          />
                        );
                      },
                    )}
                  </div>

                  <div className="flex items-center justify-center gap-3 pt-1">
                    <Button
                      type="button"
                      onClick={() => recorder.stopRecording()}
                      className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold gap-2 text-xs rounded-xl px-5 h-10 shadow-lg cursor-pointer"
                    >
                      <Square size={13} className="fill-white" />
                      Dừng &amp; Lưu bản thu âm
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={handleCancelRecording}
                      className="text-neutral-400 hover:text-white hover:bg-neutral-800 text-xs rounded-xl h-10 px-3 cursor-pointer"
                    >
                      <RotateCcw size={13} />
                      {tUi('Hủy')}
                    </Button>
                  </div>
                </div>
              );
            })()
          ) : !hasSubmitted && !hasAudio && phase === "PREP" ? (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  <Clock size={15} />
                  <span>{tUi('Thời gian chuẩn bị (Preparation Time)')}</span>
                </div>
                <span
                  className={`font-mono text-2xl font-black tabular-nums ${
                    prepRemaining <= 5
                      ? "text-rose-600 dark:text-rose-400 animate-pulse"
                      : "text-amber-700 dark:text-amber-300"
                  }`}
                >
                  {formatCountdown(prepRemaining)}
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-amber-500/20">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    prepRemaining <= 5 ? "bg-rose-500" : "bg-amber-500"
                  }`}
                  style={{
                    width: `${Math.max(0, Math.min(100, (prepRemaining / prepTotalSeconds) * 100))}%`,
                  }}
                />
              </div>

              <p className="text-xs text-text-secondary leading-relaxed">
                {tUi('Hãy đọc kỹ đề bài và sắp xếp ý chính. Khi hết giờ chuẩn bị, hệ thống sẽ tự động bắt đầu ghi âm trong')}{" "}
                <strong className="text-text-primary tabular-nums">{responseTotalSeconds} {tUi('giây')}</strong>.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  disabled={locked}
                  onClick={() => void handleStartSpeakingNow()}
                  className="bg-primary hover:bg-primary-hover text-white font-bold gap-2 text-xs rounded-xl px-5 h-10 shadow cursor-pointer"
                >
                  <Play size={13} className="fill-current" />
                  {tUi('Bắt đầu nói ngay')}
                </Button>
                <label className="text-xs text-text-secondary cursor-pointer inline-flex items-center gap-2">
                  <span>{tUi('Hoặc chọn tệp audio (tối đa 8MB):')}</span>
                  <input
                    disabled={locked}
                    type="file"
                    accept="audio/*"
                    className="text-xs"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      if (
                        !file.type.startsWith("audio/") ||
                        file.size > 8 * 1024 * 1024
                      ) {
                        toast.error(tUi('Hãy chọn tệp âm thanh tối đa 8MB.'));
                        return;
                      }
                      prepStartedRef.current = true;
                      prepDeadlineRef.current = null;
                      recorder.setAudioFile(file);
                    }}
                  />
                </label>
              </div>
            </div>
          ) : !hasSubmitted && !hasAudio ? (
            <div className="space-y-3">
              {prepExpiredFallback && (
                <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3.5 text-xs font-medium text-rose-700 dark:text-rose-300">
                  {tUi('Trình duyệt cần thao tác bấm trực tiếp để mở micro. Nhấn nút bên dưới để bắt đầu ghi âm ngay (')}{responseTotalSeconds} {tUi('giây trả lời).')}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  disabled={locked}
                  onClick={() => void handleStartSpeakingNow()}
                  className={`font-bold gap-2 text-xs rounded-xl px-5 h-10 shadow cursor-pointer ${
                    prepExpiredFallback
                      ? "bg-rose-600 hover:bg-rose-700 text-white animate-pulse"
                      : "bg-primary hover:bg-primary-hover text-white"
                  }`}
                >
                  <Mic size={14} />
                  {prepExpiredFallback
                    ? tUi('Hết giờ chuẩn bị — Bấm để ghi âm ngay')
                    : tUi('Bắt đầu ghi âm')}
                </Button>
                <label className="text-xs text-text-secondary cursor-pointer inline-flex items-center gap-2">
                  <span>{tUi('Chọn audio (tối đa 8MB):')}</span>
                  <input
                    disabled={locked}
                    type="file"
                    accept="audio/*"
                    className="text-xs"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      if (
                        !file.type.startsWith("audio/") ||
                        file.size > 8 * 1024 * 1024
                      ) {
                        toast.error(tUi('Hãy chọn tệp âm thanh tối đa 8MB.'));
                        return;
                      }
                      recorder.setAudioFile(file);
                    }}
                  />
                </label>
              </div>
            </div>
          ) : null}

          {(recorder.recordedUrl || frozenAudio || result?.audio_url) && (
            <div className="space-y-3">
              {hasSubmitted ? (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 size={13} />
                  <span>{tUi('Đã nộp bản thu âm Speaking')}</span>
                </div>
              ) : deferredSubmit ? (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 size={13} />
                  <span>{tUi('Đã lưu bản thu âm — sẽ nộp cùng toàn bộ bài thi')}</span>
                </div>
              ) : null}
              <CustomAudioPlayer
                src={recorder.recordedUrl || frozenAudio || result?.audio_url || ""}
                title={
                  hasSubmitted
                    ? tUi('Bản ghi âm đã nộp')
                    : tUi('Nghe lại bản thu âm của bạn')
                }
              />
            </div>
          )}

          {result?.grading_error && !processing && (
            <p role="status" className="text-sm text-amber-700 dark:text-amber-300">
              {result.grading_error}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {!hasSubmitted && hasAudio && !recorder.isRecording && !inputLocked && (
              <Button
                type="button"
                variant="outline"
                disabled={locked}
                onClick={() => void handleReRecord()}
                className="gap-2 rounded-xl border-border text-xs font-bold h-10 px-4 cursor-pointer"
              >
                <RotateCcw size={13} />
                {tUi('Thu âm lại')}
              </Button>
            )}
            {(!deferredSubmit || hasSubmitted) && (
              <Button
                type="button"
                disabled={
                  busy ||
                  processing ||
                  !sessionId ||
                  !ready ||
                  recorder.isRecording ||
                  (!recorder.recordedBlob && !result?.audio_url && !frozenAudio) ||
                  (!!inputLocked && !sent && !result)
                }
                onClick={() => void submit()}
                className="rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs px-5 h-10 cursor-pointer"
              >
                {waitingForTeacher
                  ? tUi('Chờ giáo viên chấm bài nộp')
                  : busy || processing
                    ? tUi('AI đang chấm bài nói…')
                    : sent || result
                      ? tUi('Thử chấm lại bài đã nộp')
                      : tUi('Nộp bài nói để AI chấm')}
              </Button>
            )}
          </div>
        </div>
      )}
      {processing && (
        <p
          role="status"
          className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-3.5 text-sm text-text-primary"
        >
          {waitingForTeacher
            ? courseTeacherGradingMessage(result)
            : result?.grading_error ||
              tUi('Đã lưu bài nộp Speaking. AI đang chấm ở chế độ nền và sẽ tự thử lại nếu dịch vụ gián đoạn. Điểm sẽ được cập nhật để tiếp tục tiến độ khóa học; giáo viên có thể xem lại sau.')}
        </p>
      )}
      {graded && (
        <div className="space-y-4 rounded-2xl border border-indigo-500 p-5">
          <p className="font-semibold">
            {tUi('Kết quả Speaking:')} {result?.final_score ?? result?.ai_score}/100
          </p>
          {result?.whisper_transcript && (
            <blockquote className="border-l-2 pl-3 text-sm italic">
              {result.whisper_transcript}
            </blockquote>
          )}
          {(recorder.recordedUrl || frozenAudio || result?.audio_url) && (
            <CustomAudioPlayer
              key={audioSegment?.take || 0}
              src={recorder.recordedUrl || frozenAudio || result!.audio_url!}
              title={tUi('Bản ghi âm đã nộp')}
              startTime={audioSegment?.offset}
              endTime={audioSegment?.end}
              autoPlay={!!audioSegment}
            />
          )}
          <SkillEvaluationFeedback
            skill="SPEAKING"
            evaluation={
              result?.teacher_grading
                ? { ...result.ai_evaluation, ...result.teacher_grading }
                : result?.ai_evaluation
            }
            onPlayIssue={(issue) =>
              setAudioSegment((current) => ({
                offset: issue.offset_seconds || 0,
                end: issue.duration_seconds
                  ? (issue.offset_seconds || 0) + issue.duration_seconds + 0.2
                  : undefined,
                take: (current?.take || 0) + 1,
              }))
            }
          />
          {result?.teacher_feedback && (
            <p className="text-sm">{result.teacher_feedback}</p>
          )}
        </div>
      )}
      <AiGradingModal
        isOpen={busy && !silentBusy && isActive}
        isVietnamese
        skill="SPEAKING"
      />
    </section>
  );
}
