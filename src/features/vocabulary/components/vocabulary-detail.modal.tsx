// Modal chi tiet tu vung kem phat am va bookmark nghia tu cho hoc vien.
"use client";

import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  Volume2,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Star,
  Loader2,
  LogIn,
} from "lucide-react";
import { vocabularyService } from "@/features/vocabulary/services/vocabulary.service";
import { resolveAudioUrl } from "@/utils/media.utils";
import { speakWord } from "@/features/practice/lib/audio.utils";
import { API_CONFIG } from "@/config/api.config";
import { api } from "@/services/api.client";
import { useAuthStore } from "@/features/auth/store/auth.store";
import { getMeaningPresentation } from "@/features/vocabulary/lib/meaning-presentation";
import { normalizeIpaPronunciation } from "@/features/vocabulary/utils/deck.filter.utils";

interface Meaning {
  meaning_order: number;
  part_of_speech: string;
  definition_vi: string;
  definition_en?: string;
  short_meaning_vi?: string;
  synonyms?: string[];
  antonyms?: string[];
  is_primary?: boolean;
  cefr_level?: string;
  domain?: string;
  examples?: Array<{
    sentence_en: string;
    sentence_vi: string;
  }>;
}

interface VocabularyDetail {
  id: string;
  _id: string;
  word: string;
  word_lowercase?: string;
  slug?: string;
  lexical_type?: string;
  pronunciation?: string;
  cefr_level?: string;
  is_root_word?: boolean;
  is_verified?: boolean;
  is_active?: boolean;
  source?: string;
  audio_url_us?: string;
  audio_url_uk?: string;
  usage_patterns?: string[];
  meanings: Meaning[];
  meanings_count?: number;
  examples_count?: number;
  created_at?: string;
  updated_at?: string;
}

interface VocabularyDetailContentProps {
  wordId: string;
  word: string;
  open: boolean;
  onAction: (message: string) => void;
}

export function VocabularyDetailContent({
  wordId,
  open,
  onAction,
}: VocabularyDetailContentProps) {
  const { i18n } = useTranslation();
  const isVietnamese = i18n.language === "vi";

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.user_id);

  const [vocabulary, setVocabulary] = useState<VocabularyDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState<"us" | "uk" | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playbackRequest = useRef(0);
  const speechRequest = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      playbackRequest.current += 1;
      audioRef.current?.pause();
      audioRef.current = null;
      if (speechRequest.current !== null) window.speechSynthesis?.cancel();
      speechRequest.current = null;
    };
  }, [open, wordId]);

  const [savedMeaningIndices, setSavedMeaningIndices] = useState<Set<number>>(
    new Set(),
  );
  const [savingMeaningIndex, setSavingMeaningIndex] = useState<number | null>(
    null,
  );

  useEffect(() => {
    if (!open || !wordId) return;
    let cancelled = false;

    const fetchDetail = async () => {
      try {
        setIsLoading(true);
        setIsPlaying(null);
        setSavingMeaningIndex(null);
        const data = await api.get<VocabularyDetail>(
          API_CONFIG.ENDPOINTS.VOCABULARY.ITEM_BY_ID(wordId),
        );
        if (cancelled) return;
        setVocabulary(data);

        if (isAuthenticated && userId) {
          try {
            const indices = await vocabularyService.getSavedMeaningIndices(
              userId,
              data._id || data.id,
            );
            if (cancelled) return;
            setSavedMeaningIndices(new Set(indices));
          } catch (err) {
            if (cancelled) return;
            console.error("Failed to fetch saved indices:", err);
            setSavedMeaningIndices(new Set());
          }
        } else {
          setSavedMeaningIndices(new Set());
        }
      } catch (err) {
        if (cancelled) return;
        console.error("Failed to fetch vocabulary detail:", err);
        setVocabulary(null);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    fetchDetail();
    return () => {
      cancelled = true;
    };
  }, [open, wordId, isAuthenticated, userId]);

  const handlePlayAudio = async (type: "us" | "uk") => {
    if (!vocabulary) return;
    const request = ++playbackRequest.current;
    audioRef.current?.pause();
    if (speechRequest.current !== null) window.speechSynthesis?.cancel();
    speechRequest.current = null;
    setIsPlaying(type);
    const isCurrent = () => playbackRequest.current === request;
    const finish = () => {
      if (isCurrent()) setIsPlaying(null);
    };
    const wordText = vocabulary.word || "";
    const rawAudioUrl =
      type === "us" ? vocabulary.audio_url_us : vocabulary.audio_url_uk;
    const playFile = (url: string) =>
      new Promise<void>((resolve, reject) => {
        const audio = new Audio(resolveAudioUrl(url));
        audioRef.current = audio;
        audio.onended = finish;
        // Errors may occur after play() resolves, while the file is streaming.
        let started = false;
        audio.onerror = () => {
          if (started) {
            finish();
            if (isCurrent())
              onAction(
                isVietnamese
                  ? "Không phát được âm thanh. Vui lòng thử lại."
                  : "Audio playback failed. Please try again.",
              );
          } else reject(new Error("Audio unavailable"));
        };
        audio
          .play()
          .then(() => {
            started = true;
            resolve();
          })
          .catch(reject);
      });
    const fallback = () => {
      if (!isCurrent()) return;
      speechRequest.current = request;
      speakWord(wordText, 0.9, type === "uk" ? "en-GB" : "en-US", {
        isCurrent,
        onEnd: () => {
          if (isCurrent()) speechRequest.current = null;
          finish();
        },
        onError: () => {
          if (!isCurrent()) return;
          speechRequest.current = null;
          finish();
          onAction(
            isVietnamese
              ? `Không phát được giọng ${
                  type === "uk" ? "Anh-Anh" : "Anh-Mỹ"
                }. Vui lòng thử lại.`
              : `Unable to play ${
                  type === "uk" ? "British" : "American"
                } pronunciation. Please try again.`,
          );
        },
      });
    };
    try {
      if (rawAudioUrl) {
        try {
          await playFile(rawAudioUrl);
          return;
        } catch {
          /* Regenerate a missing file. */
        }
      }
      if (!isCurrent()) return;
      const result = await vocabularyService.autoGenerateAudio({
        lexical_item_id: vocabulary._id || vocabulary.id,
        word: wordText,
        accent: type,
        cefr_level: vocabulary.cefr_level || "B1",
      });
      if (!isCurrent()) return;
      const url = type === "us" ? result.audio_url_us : result.audio_url_uk;
      if (!result.success || !url) {
        fallback();
        return;
      }
      setVocabulary((prev) =>
        prev
          ? {
              ...prev,
              audio_url_us: result.audio_url_us || prev.audio_url_us,
              audio_url_uk: result.audio_url_uk || prev.audio_url_uk,
            }
          : prev,
      );
      await playFile(url);
    } catch {
      fallback();
    }
  };

  const handleToggleSaveMeaning = async (meaningIndex: number) => {
    if (!vocabulary) return;
    if (!userId) {
      onAction(
        isVietnamese ? "Cần đăng nhập để lưu từ" : "Please login to save words",
      );
      return;
    }

    const lexicalItemId = vocabulary._id || vocabulary.id;
    console.log("[VocabularyDetail] Save request:", {
      userId,
      lexicalItemId,
      vocabularyId: vocabulary._id,
      vocabularyIdAlt: vocabulary.id,
      word: vocabulary.word,
      meaningIndex,
    });

    const isSaved = savedMeaningIndices.has(meaningIndex);

    try {
      setSavingMeaningIndex(meaningIndex);

      if (isSaved) {
        await vocabularyService.unsaveVocabulary(
          userId,
          lexicalItemId,
          meaningIndex,
        );
        setSavedMeaningIndices((prev) => {
          const next = new Set(prev);
          next.delete(meaningIndex);
          return next;
        });
        onAction(
          isVietnamese
            ? `Đã bỏ lưu nghĩa #${meaningIndex + 1} của "${vocabulary.word}"`
            : `Unsaved meaning #${meaningIndex + 1} of "${vocabulary.word}"`,
        );
      } else {
        await vocabularyService.saveVocabulary(
          userId,
          lexicalItemId,
          meaningIndex,
        );
        setSavedMeaningIndices((prev) => new Set([...prev, meaningIndex]));
        onAction(
          isVietnamese
            ? `Đã lưu nghĩa #${meaningIndex + 1} của "${vocabulary.word}"`
            : `Saved meaning #${meaningIndex + 1} of "${vocabulary.word}"`,
        );
      }
    } catch (err) {
      console.error("Failed to toggle save:", err);
      onAction(
        isVietnamese ? "Không thể lưu/bỏ lưu từ này" : "Failed to save/unsave",
      );
    } finally {
      setSavingMeaningIndex(null);
    }
  };

  if (!open) return null;

  return (
    <div className="px-5 py-4" aria-busy={isLoading}>
      {isLoading ? (
        <div role="status" className="flex h-40 items-center justify-center">
          <Loader2
            aria-hidden="true"
            className="h-8 w-8 animate-spin text-primary"
          />
          <span className="sr-only">
            {isVietnamese
              ? "Đang tải chi tiết từ vựng…"
              : "Loading vocabulary details…"}
          </span>
        </div>
      ) : vocabulary ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1 basis-48">
              <h3 className="text-2xl font-bold text-text-primary">
                {vocabulary.word}
              </h3>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                {vocabulary.cefr_level && (
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-sm font-medium text-primary">
                    {vocabulary.cefr_level}
                  </span>
                )}
                {vocabulary.lexical_type && (
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                    {vocabulary.lexical_type}
                  </span>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => handlePlayAudio("us")}
                className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition active:scale-95 cursor-pointer ${
                  isPlaying === "us"
                    ? "border-primary bg-primary text-white shadow-xs"
                    : "border-border bg-surface-subtle text-text-primary hover:bg-surface-hover hover:border-text-tertiary"
                }`}
                title={
                  isVietnamese
                    ? "Phát âm tiếng Anh - Mỹ (en-US)"
                    : "Play en-US pronunciation"
                }
              >
                <Volume2
                  size={15}
                  className={isPlaying === "us" ? "animate-pulse" : ""}
                />
                <span>en-US</span>
              </button>

              <button
                type="button"
                onClick={() => handlePlayAudio("uk")}
                className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition active:scale-95 cursor-pointer ${
                  isPlaying === "uk"
                    ? "border-primary bg-primary text-white shadow-xs"
                    : "border-border bg-surface-subtle text-text-primary hover:bg-surface-hover hover:border-text-tertiary"
                }`}
                title={
                  isVietnamese
                    ? "Phát âm tiếng Anh - Anh (en-UK)"
                    : "Play en-UK pronunciation"
                }
              >
                <Volume2
                  size={15}
                  className={isPlaying === "uk" ? "animate-pulse" : ""}
                />
                <span>en-UK</span>
              </button>
            </div>
          </div>

          {normalizeIpaPronunciation(vocabulary.pronunciation, vocabulary.word) && (
            <div className="rounded-xl bg-surface-hover px-4 py-3">
              <span className="font-mono text-xl text-primary">
                /{normalizeIpaPronunciation(vocabulary.pronunciation, vocabulary.word)}/
              </span>
            </div>
          )}

          {vocabulary.meanings && vocabulary.meanings.length > 0 && (
            <div className="space-y-4">
              <h4 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-text-tertiary">
                <BookOpen size={16} />
                {isVietnamese ? "Nghĩa" : "Meanings"}
              </h4>

              {vocabulary.meanings.map((meaning, idx) => {
                const isSaved = savedMeaningIndices.has(idx);
                const isSaving = savingMeaningIndex === idx;
                const presentation = getMeaningPresentation(
                  meaning,
                  idx === 0 ? vocabulary.usage_patterns : [],
                );

                return (
                  <div
                    key={idx}
                    className={`rounded-xl border p-4 ${
                      meaning.is_primary
                        ? "border-primary/30 bg-primary/5"
                        : "border-border"
                    }`}
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                          {meaning.part_of_speech}
                        </span>
                        {meaning.cefr_level && (
                          <span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-700 dark:bg-purple-900/30 dark:text-purple-400">
                            {meaning.cefr_level}
                          </span>
                        )}
                        {meaning.is_primary && (
                          <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                            <Star size={10} />
                            {isVietnamese ? "Nghĩa chính" : "Primary"}
                          </span>
                        )}
                      </div>

                      {isAuthenticated ? (
                        <button
                          onClick={() => handleToggleSaveMeaning(idx)}
                          disabled={isSaving}
                          className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                            isSaved
                              ? "bg-primary text-white hover:bg-primary-hover"
                              : "bg-surface-hover text-text-secondary hover:bg-primary/10 hover:text-primary"
                          }`}
                          title={
                            isSaved
                              ? isVietnamese
                                ? "Bỏ lưu nghĩa này"
                                : "Unsave this meaning"
                              : isVietnamese
                              ? "Lưu nghĩa này"
                              : "Save this meaning"
                          }
                        >
                          {isSaving ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : isSaved ? (
                            <BookmarkCheck size={14} />
                          ) : (
                            <Bookmark size={14} />
                          )}
                          <span>
                            {isSaving
                              ? isVietnamese
                                ? "Đang lưu..."
                                : "Saving..."
                              : isSaved
                              ? isVietnamese
                                ? "Đã lưu"
                                : "Saved"
                              : isVietnamese
                              ? "Lưu"
                              : "Save"}
                          </span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-1 rounded-full bg-surface-hover px-3 py-1.5 text-xs text-text-tertiary">
                          <LogIn size={14} />
                          <span>
                            {isVietnamese
                              ? "Đăng nhập để lưu"
                              : "Login to save"}
                          </span>
                        </div>
                      )}
                    </div>

                    <p className="text-[15px] text-text-primary">
                      {presentation.definition}
                    </p>
                    {presentation.english && (
                      <p className="mt-1 text-[13px] text-text-secondary">
                        {presentation.english}
                      </p>
                    )}
                    {presentation.patterns.length > 0 && (
                      <div className="mt-3 space-y-1">
                        <span className="text-[11px] font-medium text-text-tertiary">
                          {isVietnamese ? "Cấu trúc:" : "Usage:"}
                        </span>
                        <p className="text-[13px] text-text-secondary">
                          {presentation.patterns.join("; ")}
                        </p>
                      </div>
                    )}

                    {(meaning.synonyms?.length ?? 0) > 0 ||
                    (meaning.antonyms?.length ?? 0) > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-4">
                        {meaning.synonyms && meaning.synonyms.length > 0 && (
                          <div>
                            <span className="text-[11px] font-medium text-text-tertiary">
                              {isVietnamese ? "Đồng nghĩa:" : "Synonyms:"}
                            </span>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {meaning.synonyms.slice(0, 5).map((syn, i) => (
                                <span
                                  key={i}
                                  className="rounded bg-indigo-50 px-1.5 py-0.5 text-xs text-indigo-700 dark:bg-indigo-900/20 dark:text-indigo-400"
                                >
                                  {syn}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                        {meaning.antonyms && meaning.antonyms.length > 0 && (
                          <div>
                            <span className="text-[11px] font-medium text-text-tertiary">
                              {isVietnamese ? "Trái nghĩa:" : "Antonyms:"}
                            </span>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {meaning.antonyms.slice(0, 5).map((ant, i) => (
                                <span
                                  key={i}
                                  className="rounded bg-red-50 px-1.5 py-0.5 text-xs text-red-700 dark:bg-red-900/20 dark:text-red-400"
                                >
                                  {ant}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : null}

                    {meaning.examples && meaning.examples.length > 0 && (
                      <div className="mt-3 space-y-2">
                        <span className="text-[11px] font-medium text-text-tertiary">
                          {isVietnamese ? "Ví dụ:" : "Examples:"}
                        </span>
                        {meaning.examples.slice(0, 2).map((ex, i) => (
                          <div
                            key={i}
                            className="rounded-lg border-l-3 border-primary/50 bg-surface-hover/50 px-3 py-2"
                          >
                            <p className="text-[13px] italic text-text-primary">
                              &quot;{ex.sentence_en}&quot;
                            </p>
                            {ex.sentence_vi && (
                              <p className="mt-0.5 text-[12px] text-text-secondary">
                                {ex.sentence_vi}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {(!vocabulary.meanings || vocabulary.meanings.length === 0) && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <BookOpen className="mb-3 text-text-tertiary" size={48} />
              <p className="text-[14px] text-text-secondary">
                {isVietnamese
                  ? "Không tìm thấy nghĩa của từ này"
                  : "No meanings found for this word"}
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <BookOpen className="mb-3 text-text-tertiary" size={48} />
          <p className="text-[14px] text-text-secondary">
            {isVietnamese
              ? "Không tìm thấy thông tin từ vựng"
              : "Vocabulary not found"}
          </p>
        </div>
      )}
    </div>
  );
}
