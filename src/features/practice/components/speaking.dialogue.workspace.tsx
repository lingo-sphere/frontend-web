// Không gian luyện nói đối thoại tương tác (Role-play) quản lý audio Bot, thu âm VAD và nộp bài.
import { PracticeKeyboard } from '@/features/practice/components/practice.keyboard'
import { AiGradingModal } from '@/features/practice/components/ai.grading.modal'
import {
  useSpeakingSession,
  type RecordingSubmission,
} from "@/features/practice/hooks/use.speaking.session";
import { resolveSpeakingPolicy } from "@/features/practice/lib/speaking-policy";
import { toast } from "@/store/toast.store";
import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { ArrowLeft, MessagesSquare } from "lucide-react";
import type {
  SpeakingExercise,
  DifficultyLevel,
  DialogueTurn,
  DialogueTurnAttemptResult,
} from "@/features/practice/types/speaking";
import { resolveMediaUrlAsync } from "@/utils/media.utils";
import { PracticeExitConfirmModal } from "@/features/practice/components/practice.exit-confirm.modal";
import { SpeakingDialogueSetupCard } from "@/features/practice/components/speaking.dialogue.setup.card";
import { SpeakingDialogueHeader } from "@/features/practice/components/speaking.dialogue.header";
import { SpeakingDialogueBriefSidebar } from "@/features/practice/components/speaking.dialogue.brief.sidebar";
import { SpeakingDialogueChatStream } from "@/features/practice/components/speaking.dialogue.chat.stream";
import { SpeakingDialogueControlDock } from "@/features/practice/components/speaking.dialogue.control.dock";
import { SpeakingDialogueReviewModal } from "@/features/practice/components/speaking.dialogue.review.modal";
import { runBypassingNavigationGuard, useNavigationGuard } from "@/lib/navigation.guard";
import { tUi, useUiLanguage } from '@/i18n/ui.text'

interface SpeakingDialogueWorkspaceProps {
  exercise: SpeakingExercise;
  isVietnamese: boolean;
  initialTier?: DifficultyLevel;
  onBack: () => void;
  onBackgroundExit?: () => void;
  onSubmit: (
    transcription: string,
    duration: number,
    audioBlob?: Blob,
    difficultyChosen?: DifficultyLevel,
    dialogueTurnsResults?: DialogueTurnAttemptResult[],
    recordingSubmission?: RecordingSubmission
  ) => void | Promise<void>;
  isSubmitting?: boolean;
  gradingProgress?: { completed: number; pending: number };
}

const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

type VadState = "WAITING_FOR_SPEECH" | "SPEAKING" | "GRACE_PERIOD" | "IDLE";
type RecordingStopReason = "manual" | "silence" | "timeout";
type RecognitionEvent = {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
};
type Recognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult?: (event: RecognitionEvent) => void;
  start: () => void;
  stop: () => void;
};
type SpeechWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

export function SpeakingDialogueWorkspace({
  exercise,
  isVietnamese,
  initialTier,
  onBack,
  onBackgroundExit,
  onSubmit,
  isSubmitting = false,
  gradingProgress,
}: SpeakingDialogueWorkspaceProps) {
  useUiLanguage()
  const scenario = exercise.dialogue_scenario;
  const turns = useMemo(() => scenario?.turns || [], [scenario]);

  // 1. Cấu hình mức độ luyện tập (Scaffolding level)
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyLevel>(
    initialTier || exercise.difficulty_level || "MEDIUM"
  );
  const session = useSpeakingSession(exercise, selectedDifficulty);
  const policy = session.policy ?? resolveSpeakingPolicy(exercise, selectedDifficulty);
  const recordingSubmissionRef = useRef<RecordingSubmission | undefined>(
    undefined
  );
  const startingRef = useRef(false);
  const mountedRef = useRef(true);
  const [isStarting, setIsStarting] = useState(false);
  const recordingStartedAtRef = useRef(0);
  const stoppingRef = useRef(false);
  const [isStopping, setIsStopping] = useState(false);
  const [isRetaking, setIsRetaking] = useState(false);
  const [returningToFinalReview, setReturningToFinalReview] = useState(false);
  const [isTurnReview, setIsTurnReview] = useState(false);
  const awaitingReviewRef = useRef(false);
  const [recordingStopReason, setRecordingStopReason] = useState<RecordingStopReason>("manual");
  const reviewConfirmRef = useRef<HTMLButtonElement | null>(null);
  const botRunRef = useRef(0);
  const botSpeakingRef = useRef(false);
  const botTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const submitLockRef = useRef(false);
  const [preparingSubmission, setPreparingSubmission] = useState(false);
  const recordingTurnRef = useRef<{ index: number; take?: RecordingSubmission; previousTranscript: string } | null>(null);
  const transcriptsRef = useRef<Record<number, string>>({});
  const retakingRef = useRef(false);
  const completeRef = useRef<(reason?: RecordingStopReason) => void>(() => {});
  const [prepLeft, setPrepLeft] = useState<number | null>(null);
  const [responseLeft, setResponseLeft] = useState<number | null>(null);
  const [turnError, setTurnError] = useState("");
  const [isStarted, setIsStarted] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const exitOpenRef = useRef(false);
  const pausedAtRef = useRef(0);
  const deferredBotEndRef = useRef(false);
  const pendingBotRef = useRef<DialogueTurn | null>(null);

  // 2. State tiến trình hội thoại
  const [currentTurnIndex, setCurrentTurnIndex] = useState(0);
  const currentTurnRef = useRef(0);
  useEffect(() => {
    currentTurnRef.current = currentTurnIndex;
  }, [currentTurnIndex]);
  const botFinishedRef = useRef<() => void>(() => {});
  const [isBotSpeaking, setIsBotSpeaking] = useState(false);
  const [vadState, setVadState] = useState<VadState>("IDLE");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [turnAudioBlobs, setTurnAudioBlobs] = useState<Record<number, Blob>>(
    {}
  );
  const [turnAudioUrls, setTurnAudioUrls] = useState<Record<number, string>>(
    {}
  );
  const [turnTranscripts, setTurnTranscripts] = useState<
    Record<number, string>
  >({});
  const [turnsResults, setTurnsResults] = useState<DialogueTurnAttemptResult[]>(
    []
  );

  // 3. Audio & Web Speech Refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const speechRecognitionRef = useRef<Recognition | null>(null);

  // 3.1 Audio Replay & Playback state & refs
  const [playingAudioKey, setPlayingAudioKey] = useState<string | null>(null);
  const replayAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlsRef = useRef<string[]>([]);

  // 4. Timing measurement refs
  const turnBotFinishedTimeRef = useRef<number>(0);
  const turnSpeechStartedTimeRef = useRef<number>(0);
  const turnSpeechDurationRef = useRef<number>(0);
  const graceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const elapsedTimerRef = useRef<NodeJS.Timeout | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const [audioVolumeLevel, setAudioVolumeLevel] = useState(0);

  const activeTurn: DialogueTurn | undefined = turns[currentTurnIndex];

  useEffect(() => {
    if (isTurnReview && !showExitConfirm) reviewConfirmRef.current?.focus({ preventScroll: true });
  }, [isTurnReview, showExitConfirm]);

  // Đếm thời gian thực hành (Elapsed Timer)
  useEffect(() => {
    if (isStarted && !isFinished && !showExitConfirm) {
      elapsedTimerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (elapsedTimerRef.current) clearInterval(elapsedTimerRef.current);
    }
    return () => {
      if (elapsedTimerRef.current) clearInterval(elapsedTimerRef.current);
    };
  }, [isStarted, isFinished, showExitConfirm]);

  // Dọn dẹp âm thanh khi unmount
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      // Invalidate the latest generation, including playback started after mounting.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      botRunRef.current++;
      botSpeakingRef.current = false;
      if (botTimerRef.current) clearTimeout(botTimerRef.current);
      utteranceRef.current = null;
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
        audioPlayerRef.current = null;
      }
      if (replayAudioRef.current) {
        replayAudioRef.current.pause();
        replayAudioRef.current = null;
      }
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (mediaRecorderRef.current) {
        mediaRecorderRef.current.onstop = null;
        mediaRecorderRef.current.onerror = null;
        if (mediaRecorderRef.current.state !== "inactive")
          mediaRecorderRef.current.stop();
      }
      if (
        audioContextRef.current &&
        audioContextRef.current.state !== "closed"
      ) {
        audioContextRef.current.close();
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (graceTimerRef.current) clearTimeout(graceTimerRef.current);
      if (speechRecognitionRef.current) {
        try {
          speechRecognitionRef.current.stop();
        } catch {}
      }
      // Thu hồi tất cả Object URLs đã sinh ra
      audioUrlsRef.current.forEach((url) => {
        try {
          URL.revokeObjectURL(url);
        } catch {}
      });
    };
  }, []);

  // =========================================================================
  // AUDIO REPLAY HELPERS: Dừng và phát lại âm thanh của User và Bot
  // =========================================================================
  const stopAnyPlayback = useCallback(() => {
    if (replayAudioRef.current) {
      replayAudioRef.current.pause();
      replayAudioRef.current.currentTime = 0;
    }
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setPlayingAudioKey(null);
  }, []);

  const stopBotPlayback = useCallback(() => {
    botRunRef.current++;
    botSpeakingRef.current = false;
    if (botTimerRef.current) clearTimeout(botTimerRef.current);
    botTimerRef.current = null;
    if (audioPlayerRef.current) {
      audioPlayerRef.current.onended = null;
      audioPlayerRef.current.onerror = null;
      audioPlayerRef.current.pause();
    }
    window.speechSynthesis?.cancel();
    utteranceRef.current = null;
  }, []);
  const isCurrentBot = useCallback((run: number, number: number) =>
    mountedRef.current && run === botRunRef.current && turns[currentTurnRef.current]?.turn_number === number,
  [turns]);

  const replayUserAudio = useCallback(
    (turnIndex: number) => {
      if (isSubmitting || submitLockRef.current) return;
      if (botSpeakingRef.current || startingRef.current || mediaRecorderRef.current?.state === "recording") return;
      const audioKey = `user-${turnIndex}`;
      if (playingAudioKey === audioKey) {
        stopAnyPlayback();
        return;
      }

      stopAnyPlayback();
      let audioUrl = turnAudioUrls[turnIndex];
      if (!audioUrl && turnAudioBlobs[turnIndex]) {
        audioUrl = URL.createObjectURL(turnAudioBlobs[turnIndex]);
        audioUrlsRef.current.push(audioUrl);
        setTurnAudioUrls((prev) => ({ ...prev, [turnIndex]: audioUrl }));
      }

      if (!audioUrl) return;

      const audio = new Audio(audioUrl);
      replayAudioRef.current = audio;
      setPlayingAudioKey(audioKey);

      audio.onended = () => {
        setPlayingAudioKey(null);
      };
      audio.onerror = () => {
        setPlayingAudioKey(null);
      };
      audio.play().catch(() => setPlayingAudioKey(null));
    },
    [playingAudioKey, turnAudioUrls, turnAudioBlobs, stopAnyPlayback, isSubmitting]
  );

  const speakReplaySpeechSynthesis = useCallback((text: string) => {
    if (!("speechSynthesis" in window)) {
      setPlayingAudioKey(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 0.95;

    const voices = window.speechSynthesis.getVoices();
    const englishVoice =
      voices.find(
        (v) =>
          v.lang.startsWith("en") &&
          (v.name.includes("Natural") ||
            v.name.includes("Google") ||
            v.name.includes("Samantha") ||
            v.name.includes("Jenny"))
      ) || voices.find((v) => v.lang.startsWith("en"));
    if (englishVoice) {
      utterance.voice = englishVoice;
    }

    utterance.onend = () => setPlayingAudioKey(null);
    utterance.onerror = () => setPlayingAudioKey(null);
    window.speechSynthesis.speak(utterance);
  }, []);

  const replayBotAudio = useCallback(
    async (turn: DialogueTurn, turnIndex: number) => {
      if (botSpeakingRef.current || startingRef.current || mediaRecorderRef.current?.state === "recording") return;
      const audioKey = `bot-${turnIndex}`;
      if (playingAudioKey === audioKey) {
        stopAnyPlayback();
        return;
      }

      stopAnyPlayback();
      setPlayingAudioKey(audioKey);

      // Ưu tiên 1: Audio file từ R2 nếu có
      if (turn.prompt_audio_id) {
        try {
          const resolvedUrl = await resolveMediaUrlAsync(turn.prompt_audio_id);
          if (resolvedUrl) {
            const audio = new Audio(resolvedUrl);
            replayAudioRef.current = audio;
            audio.onended = () => setPlayingAudioKey(null);
            audio.onerror = () => {
              speakReplaySpeechSynthesis(turn.text_en);
            };
            await audio.play();
            return;
          }
        } catch {
          // fallback
        }
      }

      // Ưu tiên 2: Fallback qua Web Speech API
      speakReplaySpeechSynthesis(turn.text_en);
    },
    [playingAudioKey, stopAnyPlayback, speakReplaySpeechSynthesis]
  );

  // Cho phép thu âm lại lượt thoại (Retake turn)
  const handleRetakeTurn = useCallback(
    (turnIndex: number) => {
      if ((!isFinished && !(awaitingReviewRef.current && turnIndex === currentTurnRef.current)) || isSubmitting || submitLockRef.current || stoppingRef.current) return;
      if (
        (session.counts["turn_" + turns[turnIndex]?.turn_number] || 0) >=
        policy.max_record_attempts
      )
        return;
      if (
        mediaRecorderRef.current?.state === "recording" ||
        startingRef.current
      )
        return;
      setPrepLeft(policy.preparation_time_seconds);
      setResponseLeft(null);
      setTurnError("");
      // A retake started from the final review returns there after confirmation.
      retakingRef.current = retakingRef.current || isFinished;
      if (isFinished) setReturningToFinalReview(true);
      awaitingReviewRef.current = false;
      setIsTurnReview(false);
      setIsRetaking(true);
      stopAnyPlayback();

      // Preserve the previous take until a valid replacement is available.
      stopBotPlayback();
      currentTurnRef.current = turnIndex;
      setCurrentTurnIndex(turnIndex);
      setVadState("IDLE");
      setIsFinished(false);
      setIsReviewModalOpen(false);
    },
    [
      stopAnyPlayback,
      stopBotPlayback,
      isFinished,
      isSubmitting,
      turns,
      session.counts,
      policy.max_record_attempts,
      policy.preparation_time_seconds,
    ]
  );

  // =========================================================================
  // BOT VOICE ENGINE: Phát âm thanh của Bot
  // =========================================================================
  const speakWithSpeechSynthesis = useCallback((text: string, run: number, turnNumber: number) => {
    if (!isCurrentBot(run, turnNumber)) return;
    if (!("speechSynthesis" in window)) {
      botSpeakingRef.current = false;
      setIsBotSpeaking(false);
      setTurnError(isVietnamese ? 'Không phát được lời bot. Hãy đọc ngữ cảnh hoặc bấm bỏ qua audio.' : 'Bot audio unavailable. Read the context or skip the audio.');
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utteranceRef.current = utterance;
    utterance.lang = 'en-US'; utterance.rate = 0.95;
    utterance.voice = window.speechSynthesis.getVoices().find(v => v.lang.startsWith('en')) || null;
    utterance.onend = () => {
      if (!isCurrentBot(run, turnNumber)) return;
      utteranceRef.current = null;
      setIsBotSpeaking(false);
      turnBotFinishedTimeRef.current = Date.now();
      botFinishedRef.current();
    };
    utterance.onerror = () => {
      if (!isCurrentBot(run, turnNumber)) return;
      botSpeakingRef.current = false;
      setIsBotSpeaking(false);
      setTurnError(isVietnamese ? 'Không phát được lời bot. Bạn có thể bỏ qua audio để tiếp tục.' : 'Bot playback failed. You can skip its audio to continue.');
    };
    window.speechSynthesis.speak(utterance);
  }, [isCurrentBot, isVietnamese]);

  const playBotAudio = useCallback(async (turn: DialogueTurn) => {
    if (exitOpenRef.current) { pendingBotRef.current = turn; return; }
    if (!mountedRef.current || turns[currentTurnRef.current]?.turn_number !== turn.turn_number) return;
    stopBotPlayback();
    const run = botRunRef.current;
    botSpeakingRef.current = true;
    setIsBotSpeaking(true); setVadState('IDLE'); setTurnError('');
    let fallbackStarted = false;
    const fallback = () => {
      if (fallbackStarted || !isCurrentBot(run, turn.turn_number)) return;
      fallbackStarted = true;
      speakWithSpeechSynthesis(turn.text_en, run, turn.turn_number);
    };
    if (turn.prompt_audio_id) {
      try {
        const url = await resolveMediaUrlAsync(turn.prompt_audio_id);
        if (!isCurrentBot(run, turn.turn_number)) return;
        if (url) {
          const player = new Audio(url); audioPlayerRef.current = player;
          player.onended = () => {
            if (!isCurrentBot(run, turn.turn_number)) return;
            turnBotFinishedTimeRef.current = Date.now(); botFinishedRef.current();
          };
          player.onerror = fallback;
          await player.play();
          return;
        }
      } catch { /* Try TTS once when stored media cannot be played. */ }
    }
    fallback();
  }, [turns, stopBotPlayback, isCurrentBot, speakWithSpeechSynthesis]);

  const scheduleBotAudio = useCallback((turn: DialogueTurn, delay: number) => {
    if (botTimerRef.current) clearTimeout(botTimerRef.current);
    const generation = botRunRef.current;
    botTimerRef.current = setTimeout(() => {
      botTimerRef.current = null;
      if (mountedRef.current && generation === botRunRef.current) void playBotAudio(turn);
    }, delay);
  }, [playBotAudio]);

  // Khi Bot nói xong -> Chuyển sang lượt của User hoặc turn tiếp (CHỜ USER TỰ BẤM NÚT THU ÂM)
  const finishDialogue = useCallback(() => {
    stopBotPlayback();
    awaitingReviewRef.current = false;
    setIsTurnReview(false);
    setPrepLeft(null); setResponseLeft(null);
    setIsFinished(true);
    setIsReviewModalOpen(true);
    setIsBotSpeaking(false);
    setVadState("IDLE");
    if (elapsedTimerRef.current) clearInterval(elapsedTimerRef.current);
  }, [stopBotPlayback]);

  const confirmUserTurn = useCallback(() => {
    const index = currentTurnRef.current;
    if (!awaitingReviewRef.current || exitOpenRef.current || startingRef.current || stoppingRef.current || isSubmitting || submitLockRef.current || !turnAudioBlobs[index]) return;
    // Lock synchronously so double clicks cannot skip a turn or play bot twice.
    awaitingReviewRef.current = false;
    setIsTurnReview(false);
    setIsRetaking(false);
    setTurnError("");
    stopAnyPlayback();
    if (retakingRef.current) {
      retakingRef.current = false;
      setReturningToFinalReview(false);
      finishDialogue();
      return;
    }
    const nextIndex = index + 1;
    if (nextIndex >= turns.length) { finishDialogue(); return; }
    currentTurnRef.current = nextIndex;
    setCurrentTurnIndex(nextIndex);
    if (turns[nextIndex].speaker === "AI") scheduleBotAudio(turns[nextIndex], 300);
    else { setPrepLeft(policy.preparation_time_seconds); setVadState("IDLE"); }
  }, [isSubmitting, turnAudioBlobs, turns, stopAnyPlayback, finishDialogue, scheduleBotAudio, policy.preparation_time_seconds]);

  const handleBotFinished = useCallback(() => {
    if (exitOpenRef.current) { deferredBotEndRef.current = true; return; }
    const index = currentTurnRef.current;
    if (turns[index]?.speaker !== "AI") return;
    currentTurnRef.current = index + 1;
    setIsBotSpeaking(false);
    stopBotPlayback();
    const nextTurn = turns[index + 1];

    if (nextTurn && nextTurn.speaker === "USER") {
      setCurrentTurnIndex(index + 1);
      setPrepLeft(policy.preparation_time_seconds);
      setTurnError("");
      setVadState("IDLE");
    } else if (nextTurn && nextTurn.speaker === "AI") {
      setCurrentTurnIndex(index + 1);
      scheduleBotAudio(nextTurn, 600);
    } else {
      // Đã hết các turns
      finishDialogue();
    }
  }, [turns, scheduleBotAudio, stopBotPlayback, policy.preparation_time_seconds, finishDialogue]);
  useEffect(() => {
    botFinishedRef.current = handleBotFinished;
  }, [handleBotFinished]);

  // =========================================================================
  // USER VAD & RECORDING: Thu âm & Phát hiện khoảng lặng thông minh
  // =========================================================================
  const startUserTurnRecording = async () => {
    if (!mountedRef.current || activeTurn?.speaker !== "USER" || isFinished || awaitingReviewRef.current || exitOpenRef.current || isSubmitting || submitLockRef.current || botSpeakingRef.current || stoppingRef.current || startingRef.current || mediaRecorderRef.current?.state === "recording")
      return;
    startingRef.current = true;
    setIsStarting(true);
    setTurnError("");
    try {
      stopAnyPlayback();
      if (typeof MediaRecorder === "undefined") throw new Error(tUi('Trình duyệt chưa hỗ trợ ghi âm'));
      recordedChunksRef.current = [];
      turnSpeechDurationRef.current = 0;
      turnSpeechStartedTimeRef.current = 0;

      // Khởi tạo Microphone Stream nếu chưa có
      if (!mediaStreamRef.current) {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        mediaStreamRef.current = stream;
        if (!mountedRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
      }

      // Khởi tạo AudioContext cho VAD nếu chưa có
      if (!audioContextRef.current || audioContextRef.current.state === "closed") {
        const AudioCtx =
          window.AudioContext || (window as SpeechWindow).webkitAudioContext;
        if (!AudioCtx) throw new Error(tUi('Trình duyệt chưa hỗ trợ ghi âm'));
        audioContextRef.current = new AudioCtx();
      }
      if (audioContextRef.current.state === "suspended") {
        await audioContextRef.current.resume();
      }

      await session.ensure();
      if (!mountedRef.current) {
        mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
        return;
      }
      recordingTurnRef.current = { index: currentTurnRef.current, take: recordingSubmissionRef.current, previousTranscript: transcriptsRef.current[currentTurnRef.current] || "" };
      const audioCtx = audioContextRef.current;
      const source = audioCtx.createMediaStreamSource(mediaStreamRef.current);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      analyserRef.current = analyser;

      // Khởi tạo MediaRecorder
      const mimeType = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/ogg'].find(type => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(mediaStreamRef.current, mimeType ? { mimeType } : undefined);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          recordedChunksRef.current.push(e.data);
        }
      };

      recorder.onstart = () => {
        recordingStartedAtRef.current = Date.now();
      };
      setPrepLeft(null);
      setResponseLeft(session.getPolicy()?.response_time_seconds ?? policy.response_time_seconds);
      recorder.onerror = () => {
        recorder.onstop = null;
        if (recorder.state !== 'inactive') recorder.stop();
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        if (graceTimerRef.current) clearTimeout(graceTimerRef.current);
        mediaStreamRef.current?.getTracks().forEach(track => track.stop());
        mediaStreamRef.current = null;
        try { if (speechRecognitionRef.current) { speechRecognitionRef.current.onresult = undefined; speechRecognitionRef.current.stop(); } } catch {}
        stoppingRef.current = false; setIsStopping(false);
        const context = recordingTurnRef.current;
        if (context) { transcriptsRef.current[context.index] = context.previousTranscript; setTurnTranscripts(prev => ({ ...prev, [context.index]: context.previousTranscript })); }
        setVadState('IDLE'); setResponseLeft(null);
        if (turnAudioBlobs[currentTurnRef.current]) {
          awaitingReviewRef.current = true; setIsTurnReview(true); setIsRetaking(false);
        }
        setTurnError(isVietnamese ? 'Ghi âm bị gián đoạn. Bản thu trước vẫn được giữ nếu có.' : 'Recording interrupted. Any previous take is preserved.');
      };
      recorder.start(100);
      transcriptsRef.current[currentTurnRef.current] = "";
      setTurnTranscripts(prev => ({ ...prev, [currentTurnRef.current]: "" }));
      setVadState("WAITING_FOR_SPEECH");

      // Khởi động Web Speech Recognition (nếu browser hỗ trợ) để lấy text thô
      initSpeechRecognition();

      // Khởi động VAD Loop
      startVadLoop();
    } catch (err) {
      setPrepLeft(null);
      setTurnError(
        err instanceof Error ? err.message : tUi('Không thể bắt đầu thu âm')
      );
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
      setVadState("IDLE");
      setResponseLeft(null);
      if (turnAudioBlobs[currentTurnRef.current]) {
        const previous = turnsResults.find(row => row.turn_number === activeTurn.turn_number)?.user_transcription || "";
        transcriptsRef.current[currentTurnRef.current] = previous;
        setTurnTranscripts(prev => ({ ...prev, [currentTurnRef.current]: previous }));
        awaitingReviewRef.current = true; setIsTurnReview(true); setIsRetaking(false);
      }
    } finally {
      startingRef.current = false;
      setIsStarting(false);
    }
  };

  const requestRetake = (turnIndex: number) => {
    const recordImmediately = awaitingReviewRef.current && turnIndex === currentTurnRef.current;
    handleRetakeTurn(turnIndex);
    if (recordImmediately) void startUserTurnRecording();
  };

  // Web Speech Recognition
  const initSpeechRecognition = () => {
    const SpeechRecognition =
      (window as SpeechWindow).SpeechRecognition ||
      (window as SpeechWindow).webkitSpeechRecognition;
    if (SpeechRecognition) {
      try {
        const rec = new SpeechRecognition();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = "en-US";
        const index = recordingTurnRef.current?.index ?? currentTurnRef.current;
        rec.onresult = (e: RecognitionEvent) => {
          let text = "";
          for (let i = 0; i < e.results.length; i++) {
            text += e.results[i][0].transcript + " ";
          }
          transcriptsRef.current[index] = text.trim();
          setTurnTranscripts((prev) => ({
            ...prev,
            [index]: text.trim(),
          }));
        };
        speechRecognitionRef.current = rec;
        rec.start();
      } catch {}
    }
  };

  // VAD Loop: Giám sát âm lượng và Grace Period
  const startVadLoop = () => {
    const analyser = analyserRef.current;
    if (!analyser) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    const SILENCE_THRESHOLD = 18; // Ngưỡng âm lượng phát hiện tiếng nói
    const GRACE_PERIOD_MS = 2000; // 2.0s Grace Period sau khi đã cất tiếng nói

    const checkVolume = () => {
      if (exitOpenRef.current) { animationFrameRef.current = requestAnimationFrame(checkVolume); return; }
      analyser.getByteFrequencyData(dataArray);
      let sum = 0;
      for (let i = 0; i < bufferLength; i++) {
        sum += dataArray[i];
      }
      const average = sum / bufferLength;
      setAudioVolumeLevel(Math.min(100, Math.round((average / 128) * 100)));

      const isSpeakingNow = average > SILENCE_THRESHOLD;

      setVadState((currentVadState) => {
        if (currentVadState === "WAITING_FOR_SPEECH") {
          if (isSpeakingNow) {
            // Người học bắt đầu cất tiếng nói!
            turnSpeechStartedTimeRef.current = Date.now();
            return "SPEAKING";
          }
          return "WAITING_FOR_SPEECH";
        }

        if (currentVadState === "SPEAKING") {
          if (!isSpeakingNow) {
            // Bắt đầu khoảng lặng -> Chuyển sang GRACE_PERIOD và đếm ngược
            if (!graceTimerRef.current) {
              graceTimerRef.current = setTimeout(() => {
                // Hết grace period mà vẫn im lặng -> Tự động chốt lượt!
                completeRef.current("silence");
              }, GRACE_PERIOD_MS);
            }
            return "GRACE_PERIOD";
          }
          return "SPEAKING";
        }

        if (currentVadState === "GRACE_PERIOD") {
          if (isSpeakingNow) {
            // Người học nói tiếp -> Huỷ grace timer!
            if (graceTimerRef.current) {
              clearTimeout(graceTimerRef.current);
              graceTimerRef.current = null;
            }
            return "SPEAKING";
          }
          return "GRACE_PERIOD";
        }

        return currentVadState;
      });

      animationFrameRef.current = requestAnimationFrame(checkVolume);
    };

    animationFrameRef.current = requestAnimationFrame(checkVolume);
  };

  // Kết thúc lượt nói của User (tự động qua VAD hoặc bấm nút thủ công)
  const handleCompleteUserTurn = useCallback((reason: RecordingStopReason = "manual") => {
    if (stoppingRef.current) return;
    if (graceTimerRef.current) {
      clearTimeout(graceTimerRef.current);
      graceTimerRef.current = null;
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (speechRecognitionRef.current) {
      try {
        speechRecognitionRef.current.onresult = undefined;
        speechRecognitionRef.current.stop();
      } catch {}
    }

    setResponseLeft(null);
    setPrepLeft(null);
    setVadState("IDLE");
    setAudioVolumeLevel(0);

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      stoppingRef.current = true;
      setIsStopping(true);
      const context = recordingTurnRef.current;
      const turnIndex = context?.index ?? currentTurnRef.current;
      recorder.onstop = async () => {
        const audioBlob = new Blob(recordedChunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        recorder.onstop = null;
        recorder.onerror = null;
        recorder.ondataavailable = null;
        mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
        stoppingRef.current = false;
        if (!mountedRef.current) return;
        if (audioBlob.size < 100) {
          setIsStopping(false);
          if (context) { transcriptsRef.current[turnIndex] = context.previousTranscript; setTurnTranscripts(prev => ({ ...prev, [turnIndex]: context.previousTranscript })); }
          setTurnError(isVietnamese ? 'Bản thu trống. Hãy thu lại; bản thu trước vẫn được giữ nếu có.' : 'Empty recording. Record again; any previous take is preserved.');
          if (turnAudioUrls[turnIndex]) {
            awaitingReviewRef.current = true; setIsTurnReview(true); setIsRetaking(false);
          }
          return;
        }
        let reservedTake = context?.take;
        try {
          reservedTake = await session.reserve(turns[turnIndex]?.turn_number || 0);
          recordingSubmissionRef.current = reservedTake;
        } catch (reserveErr) {
          setIsStopping(false);
          setTurnError(reserveErr instanceof Error ? reserveErr.message : (isVietnamese ? 'Không thể ghi nhận lượt thu âm.' : 'Could not reserve recording take.'));
          return;
        }
        setIsStopping(false);
        const objectUrl = URL.createObjectURL(audioBlob);
        const oldUrl = turnAudioUrls[turnIndex];
        if (oldUrl) URL.revokeObjectURL(oldUrl);
        audioUrlsRef.current.push(objectUrl);

        setTurnAudioBlobs((prev) => ({
          ...prev,
          [turnIndex]: audioBlob,
        }));
        setTurnAudioUrls((prev) => ({
          ...prev,
          [turnIndex]: objectUrl,
        }));

        const speakingDurationSeconds = Math.max(
          0,
          (Date.now() - recordingStartedAtRef.current) / 1000
        );
        const turnResult: DialogueTurnAttemptResult = {
          turn_number:
            turns[turnIndex]?.turn_number || turnIndex + 1,
          user_transcription: transcriptsRef.current[turnIndex] || "",
          audio_url: objectUrl,
          recording_take_id: reservedTake?.recording_take_id,
          speaking_duration_seconds: speakingDurationSeconds,
        };

        setTurnsResults((prev) => [...prev.filter(row => row.turn_number !== turnResult.turn_number), turnResult]);
        // Recording completion never advances the conversation. The learner
        // can listen/retake and explicitly accept the audio, even on the last turn.
        setRecordingStopReason(reason);
        setIsRetaking(false);
        awaitingReviewRef.current = true;
        setIsTurnReview(true);
      };
      recorder.stop();
    }
  }, [turns, turnAudioUrls, isVietnamese]);

  // Hoàn thành toàn bài đối thoại
  // Bắt đầu phiên thực hành (User Gesture)
  const handleStartPractice = () => {
    if (isSubmitting || submitLockRef.current || startingRef.current || stoppingRef.current) return;
    stopBotPlayback();
    currentTurnRef.current = 0;
    recordingSubmissionRef.current = undefined;
    transcriptsRef.current = {};
    stopAnyPlayback();
    session.reset();
    retakingRef.current = false;
    setReturningToFinalReview(false);
    awaitingReviewRef.current = false;
    setIsTurnReview(false);
    setIsRetaking(false);
    audioUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    audioUrlsRef.current = [];
    setTurnAudioBlobs({});
    setTurnAudioUrls({});
    setTurnTranscripts({});
    setPrepLeft(null);
    setResponseLeft(null);
    setTurnError("");
    setIsStarted(true);
    setIsFinished(false);
    setIsReviewModalOpen(false);
    setCurrentTurnIndex(0);
    setElapsedSeconds(0);
    setTurnsResults([]);
    setVadState("IDLE");

    // Unlock AudioContext an toàn bằng User Gesture
    const AudioCtx =
      window.AudioContext || (window as SpeechWindow).webkitAudioContext;
    if (AudioCtx) {
      if (audioContextRef.current && audioContextRef.current.state !== "closed")
        void audioContextRef.current.close();
      audioContextRef.current = new AudioCtx();
      audioContextRef.current.resume();
    }

    // Bot bắt đầu lượt 1 nếu lượt 1 là AI
    if (turns.length > 0 && turns[0].speaker === "AI") {
      scheduleBotAudio(turns[0], 500);
    } else {
      // A learner-first dialogue uses the same preparation policy.
      setPrepLeft(policy.preparation_time_seconds);
      setVadState("IDLE");
    }
  };

  // Nộp bài lên hệ thống (Gửi kèm toàn bộ audio của các lượt đối thoại)
  const handleFinalSubmit = async () => {
    if (!isFinished || awaitingReviewRef.current || startingRef.current || stoppingRef.current || isSubmitting || submitLockRef.current) return;
    submitLockRef.current = true;
    setPreparingSubmission(true);
    try {
      const userTurns = turns.filter(t => t.speaker === 'USER');
      if (!userTurns.length) throw new Error(tUi('Hội thoại không có lượt của người học'));
      const packed = await Promise.all(userTurns.map(async turn => {
        const index = turns.indexOf(turn), blob = turnAudioBlobs[index];
        const result = turnsResults.find(r => r.turn_number === turn.turn_number);
        if (!blob || blob.size < 100 || !result?.recording_take_id) throw new Error(tUi('Hãy thu âm đủ từng lượt trước khi nộp bài'));
        return { ...result, audio_url: undefined, audio_data: await blobToBase64(blob), mime_type: blob.type || 'audio/webm' };
      }));
      const duration = packed.reduce((sum, r) => sum + (r.speaking_duration_seconds ?? 0), 0);
      const transcript = userTurns.map(turn => transcriptsRef.current[turns.indexOf(turn)] || '').filter(Boolean).join('. ');
      if (mountedRef.current) await onSubmit(transcript, duration, undefined, selectedDifficulty, packed, recordingSubmissionRef.current);
    } catch (error) {
      if (mountedRef.current) toast.error(error instanceof Error ? error.message : tUi('Không thể chuẩn bị bản thu để nộp'));
    } finally {
      submitLockRef.current = false;
      if (mountedRef.current) setPreparingSubmission(false);
    }
  };

  useEffect(() => {
    completeRef.current = handleCompleteUserTurn;
  }, [handleCompleteUserTurn]);
  const startRef = useRef<() => Promise<void>>(async () => {});
  useEffect(() => {
    startRef.current = startUserTurnRecording;
  });
  useEffect(() => {
    if (prepLeft === null || showExitConfirm) return;
    if (prepLeft === 0) {
      void startRef.current();
      return;
    }
    const timer = setTimeout(
      () =>
        setPrepLeft((value) =>
          value === null ? null : Math.max(0, value - 1)
        ),
      1000
    );
    return () => clearTimeout(timer);
  }, [prepLeft, showExitConfirm]);
  useEffect(() => {
    if (responseLeft === null || showExitConfirm) return;
    if (responseLeft === 0) {
      completeRef.current("timeout");
      return;
    }
    const timer = setTimeout(
      () =>
        setResponseLeft((value) =>
          value === null ? null : Math.max(0, value - 1)
        ),
      1000
    );
    return () => clearTimeout(timer);
  }, [responseLeft, showExitConfirm]);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  const pendingNavigationRef = useRef<(() => void) | null>(null);

  const pauseAndShowExitConfirm = () => {
    stopAnyPlayback();
    exitOpenRef.current = true; pausedAtRef.current = Date.now();
    if (graceTimerRef.current) { clearTimeout(graceTimerRef.current); graceTimerRef.current = null; }
    if (mediaRecorderRef.current?.state === 'recording') mediaRecorderRef.current.pause();
    audioPlayerRef.current?.pause(); window.speechSynthesis?.pause();
    setShowExitConfirm(true);
  };

  useNavigationGuard({
    active: isStarted && !isFinished && !isSubmitting,
    beforeUnload: true,
    onAttemptLeave: (proceed) => {
      if (isSubmitting || submitLockRef.current || startingRef.current || stoppingRef.current) {
        return;
      }
      pendingNavigationRef.current = proceed;
      pauseAndShowExitConfirm();
    },
  });

  const handleBackClick = () => {
    if (isSubmitting || submitLockRef.current) return;
    if (startingRef.current || stoppingRef.current) return;
    pendingNavigationRef.current = null;
    if (isStarted && !isFinished) {
      pauseAndShowExitConfirm();
    } else {
      runBypassingNavigationGuard(onBack);
    }
  };

  const handleConfirmExit = () => {
    stopBotPlayback();
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
    }
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
    }
    if (replayAudioRef.current) {
      replayAudioRef.current.pause();
    }
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setShowExitConfirm(false);
    const proceed = pendingNavigationRef.current;
    pendingNavigationRef.current = null;
    if (proceed) {
      proceed();
    } else {
      runBypassingNavigationGuard(onBack);
    }
  };

  const handleResume = () => {
    pendingNavigationRef.current = null;
    const pausedMs = pausedAtRef.current ? Date.now() - pausedAtRef.current : 0;
    pausedAtRef.current = 0; exitOpenRef.current = false;
    if (mediaRecorderRef.current?.state === 'paused') {
      recordingStartedAtRef.current += pausedMs;
      mediaRecorderRef.current.resume();
      setVadState(state => state === 'GRACE_PERIOD' ? 'SPEAKING' : state);
    }
    window.speechSynthesis?.resume();
    if (deferredBotEndRef.current) { deferredBotEndRef.current = false; handleBotFinished(); }
    else if (pendingBotRef.current) { const turn = pendingBotRef.current; pendingBotRef.current = null; void playBotAudio(turn); }
    else if (botSpeakingRef.current && audioPlayerRef.current?.paused) void audioPlayerRef.current.play().catch(() => { void playBotAudio(turns[currentTurnRef.current]); });
    setShowExitConfirm(false);
  };

  if (!isStarted) {
    return (
      <PracticeKeyboard
        as="main"
        features={['record', 'submit']}
        data-speaking-workspace
        className="w-full px-4 py-4 sm:px-6 lg:px-8 space-y-4"
        headerSlot={
          <button
            type="button"
            data-practice-action="exit"
            onClick={onBack}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border/90 bg-card px-3.5 text-xs font-semibold text-text-secondary shadow-2xs transition-all hover:border-primary/40 hover:text-text-primary cursor-pointer"
          >
            <ArrowLeft size={15} />
            <span>{isVietnamese ? "Quay lại danh sách" : "Back to list"}</span>
          </button>
        }
      >
        <SpeakingDialogueSetupCard
          exercise={exercise}
          scenario={scenario}
          selectedDifficulty={selectedDifficulty}
          isVietnamese={isVietnamese}
          isBusy={isSubmitting || preparingSubmission}
          onSelectDifficulty={setSelectedDifficulty}
          onStart={handleStartPractice}
        />
      </PracticeKeyboard>
    );
  }

  const isBusy = isSubmitting || preparingSubmission;

  const handleKeepPreviousTake = () => {
    setPrepLeft(null);
    setTurnError("");
    setIsRetaking(false);
    awaitingReviewRef.current = true;
    setIsTurnReview(true);
  };

  const liveStageBadge = isFinished
    ? {
        label: isVietnamese ? "Đã hoàn thành" : "Completed",
        dotClass: "bg-emerald-500",
        pillClass:
          "border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300",
      }
    : activeTurn?.speaker === "AI" && isBotSpeaking
      ? {
          label: isVietnamese
            ? `${activeTurn.speaker_name} đang nói`
            : `${activeTurn.speaker_name} speaking`,
          dotClass: "bg-indigo-500 animate-pulse",
          pillClass:
            "border-indigo-200/80 bg-indigo-50 text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300",
        }
      : activeTurn?.speaker === "USER" && vadState !== "IDLE"
        ? {
            label: isVietnamese ? "Đang thu âm" : "Recording live",
            dotClass: "bg-rose-500 animate-ping",
            pillClass:
              "border-rose-200/80 bg-rose-50 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300",
          }
        : activeTurn?.speaker === "USER" && isTurnReview
          ? {
              label: isVietnamese ? "Kiểm tra bản thu" : "Review recording",
              dotClass: "bg-primary",
              pillClass:
                "border-indigo-200/80 bg-indigo-50 text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300",
            }
          : activeTurn?.speaker === "USER"
            ? {
                label: isVietnamese ? "Đến lượt bạn" : "Your turn",
                dotClass: "bg-sky-500 animate-pulse",
                pillClass:
                  "border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-300",
              }
            : {
                label: isVietnamese ? "Sẵn sàng" : "Ready",
                dotClass: "bg-text-tertiary",
                pillClass:
                  "border-border bg-surface-subtle text-text-secondary",
              };

  return (
    <PracticeKeyboard
      as="main"
      features={["record", "submit"]}
      data-speaking-workspace
      className="flex min-h-[calc(100dvh-4rem)] flex-col bg-background lg:h-[calc(100dvh-4rem)]"
    >
      <SpeakingDialogueHeader
        exercise={exercise}
        scenario={scenario}
        selectedDifficulty={selectedDifficulty}
        isVietnamese={isVietnamese}
        elapsedSeconds={elapsedSeconds}
        formatTimer={formatTimer}
        currentTurnIndex={currentTurnIndex}
        totalTurns={turns.length}
        isFinished={isFinished}
        onBackClick={handleBackClick}
      />

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <SpeakingDialogueBriefSidebar
          scenario={scenario}
          turns={turns}
          currentTurnIndex={currentTurnIndex}
          isFinished={isFinished}
          isBotSpeaking={isBotSpeaking}
          isTurnReview={isTurnReview}
          vadState={vadState}
          turnAudioUrls={turnAudioUrls}
          turnAudioBlobs={turnAudioBlobs}
          isVietnamese={isVietnamese}
        />

        <section
          aria-label={isVietnamese ? "Hội thoại của bạn" : "Your conversation"}
          className="flex min-h-[520px] min-w-0 flex-1 flex-col border-t border-border/80 bg-surface-subtle/40 lg:min-h-0 lg:border-t-0"
        >
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border/75 bg-card/80 px-4 py-2.5 backdrop-blur-xs sm:px-6">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-indigo-200/70 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400">
                <MessagesSquare className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">
                {isVietnamese ? "Hội thoại của bạn" : "Your conversation"}
              </h2>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${liveStageBadge.pillClass}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${liveStageBadge.dotClass}`} />
              <span>{liveStageBadge.label}</span>
            </span>
          </div>

          <SpeakingDialogueChatStream
            turns={turns}
            currentTurnIndex={currentTurnIndex}
            isFinished={isFinished}
            isBotSpeaking={isBotSpeaking}
            isTurnReview={isTurnReview}
            vadState={vadState}
            selectedDifficulty={selectedDifficulty}
            showHints={policy.show_hints}
            maxRecordAttempts={policy.max_record_attempts}
            turnCounts={session.counts}
            turnTranscripts={turnTranscripts}
            turnAudioUrls={turnAudioUrls}
            turnAudioBlobs={turnAudioBlobs}
            playingAudioKey={playingAudioKey}
            isBusy={isBusy}
            isStarting={isStarting}
            isStopping={isStopping}
            isVietnamese={isVietnamese}
            onReplayBotAudio={replayBotAudio}
            onReplayUserAudio={replayUserAudio}
            onRequestRetake={requestRetake}
          />

          <SpeakingDialogueControlDock
            activeTurn={activeTurn}
            turnsCount={turns.length}
            currentTurnIndex={currentTurnIndex}
            isFinished={isFinished}
            isTurnReview={isTurnReview}
            isRetaking={isRetaking}
            returningToFinalReview={returningToFinalReview}
            vadState={vadState}
            recordingStopReason={recordingStopReason}
            audioVolumeLevel={audioVolumeLevel}
            prepLeft={prepLeft}
            responseLeft={responseLeft}
            turnError={turnError}
            elapsedSeconds={elapsedSeconds}
            formatTimer={formatTimer}
            maxRecordAttempts={policy.max_record_attempts}
            turnCounts={session.counts}
            hasCurrentTurnAudioBlob={Boolean(turnAudioBlobs[currentTurnIndex])}
            playingAudioKey={playingAudioKey}
            isBusy={isBusy}
            isStarting={isStarting}
            isStopping={isStopping}
            isVietnamese={isVietnamese}
            reviewConfirmRef={reviewConfirmRef}
            onBotFinished={handleBotFinished}
            onReplayUserAudio={replayUserAudio}
            onRequestRetake={requestRetake}
            onConfirmUserTurn={confirmUserTurn}
            onStartUserTurnRecording={() => void startUserTurnRecording()}
            onCompleteUserTurn={() => handleCompleteUserTurn()}
            onKeepPreviousTake={handleKeepPreviousTake}
            onStartPractice={handleStartPractice}
            onOpenReviewModal={() => setIsReviewModalOpen(true)}
          />

          <SpeakingDialogueReviewModal
            isOpen={isReviewModalOpen}
            turns={turns}
            elapsedSeconds={elapsedSeconds}
            formatTimer={formatTimer}
            turnTranscripts={turnTranscripts}
            turnAudioUrls={turnAudioUrls}
            turnAudioBlobs={turnAudioBlobs}
            playingAudioKey={playingAudioKey}
            turnCounts={session.counts}
            maxRecordAttempts={policy.max_record_attempts}
            isFinished={isFinished}
            isStarting={isStarting}
            isSubmitting={isSubmitting}
            preparingSubmission={preparingSubmission}
            isVietnamese={isVietnamese}
            onClose={() => setIsReviewModalOpen(false)}
            onReplayBotAudio={replayBotAudio}
            onReplayUserAudio={replayUserAudio}
            onRequestRetake={requestRetake}
            onRestartPractice={handleStartPractice}
            onFinalSubmit={handleFinalSubmit}
          />
        </section>
      </div>

      <AiGradingModal
        isOpen={isSubmitting}
        isVietnamese={isVietnamese}
        skill="SPEAKING"
        progress={gradingProgress}
        onBackgroundExit={onBackgroundExit ?? onBack}
      />

      <PracticeExitConfirmModal
        isOpen={showExitConfirm}
        onClose={handleResume}
        onConfirmExit={handleConfirmExit}
        title={
          isVietnamese ? "Rời khỏi phòng hội thoại?" : "Exit Dialogue Session?"
        }
        description={
          isVietnamese
            ? "Phiên đối thoại với AI đang diễn ra. Nếu thoát bây giờ, các lượt thoại bạn đã thu âm sẽ bị hủy bỏ."
            : "Interactive dialogue is in progress. If you exit now, your dialogue turns will be discarded."
        }
        savedNotice={
          isVietnamese
            ? "Hãy hoàn thành toàn bộ các lượt thoại để AI chấm điểm phản xạ và lưu kết quả vào tiến trình."
            : "Complete all turns to get AI evaluation and update your practice history."
        }
        confirmText={isVietnamese ? "Thoát hội thoại" : "Exit Session"}
        cancelText={isVietnamese ? "Tiếp tục hội thoại" : "Resume Dialogue"}
      />
    </PracticeKeyboard>
  );
}
