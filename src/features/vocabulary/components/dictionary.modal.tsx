"use client";

import { useState, useEffect, useRef, useId } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowLeft,
  Search,
  X,
  BookOpen,
  Clock,
  Trash2,
  Loader2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { vocabularyService } from "@/features/vocabulary/services/vocabulary.service";
import { VocabularyDetailContent } from "./vocabulary-detail.modal";
import type {
  LookupResultItem,
  SearchHistoryResponse,
} from "@/features/vocabulary/schemas/vocabulary.schema";

interface DictionaryModalProps {
  initialQuery?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAction: (message: string) => void;
  userId?: string | null;
}

export function DictionaryModal(props: DictionaryModalProps) {
  return (
    <Dialog.Root open={props.open} onOpenChange={props.onOpenChange}>
      {props.open && (
        <DictionarySession
          key={`${props.userId || "guest"}:${props.initialQuery || ""}`}
          {...props}
        />
      )}
    </Dialog.Root>
  );
}

function DictionarySession({
  initialQuery = "",
  onAction,
  userId,
}: DictionaryModalProps) {
  const { i18n } = useTranslation();
  const vi = i18n.language === "vi";
  const [query, setQuery] = useState(initialQuery);
  const [lookup, setLookup] = useState<{
    query: string;
    results: LookupResultItem[];
    status: "loading" | "ready" | "error";
  }>({ query: "", results: [], status: "ready" });
  const [history, setHistory] = useState<SearchHistoryResponse["results"]>([]);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [selectedWord, setSelectedWord] = useState<{
    id: string;
    word: string;
  } | null>(null);
  const [retry, setRetry] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const scrollPosition = useRef(0);
  const opener = useRef<HTMLElement | null>(
    typeof document === "undefined"
      ? null
      : (document.activeElement as HTMLElement),
  );
  const listId = useId();
  const hintId = useId();
  const search = query.trim();
  const showHistory = !search;
  const results =
    lookup.query === search && lookup.status === "ready" ? lookup.results : [];
  const loading =
    search.length >= 2 &&
    (lookup.query !== search || lookup.status === "loading");
  const failed = lookup.query === search && lookup.status === "error";
  const options = showHistory ? history : results;

  useEffect(() => {
    if (search.length < 2) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLookup({ query: search, results: [], status: "loading" });
      try {
        const response = await vocabularyService.lookup(search, 8);
        if (!cancelled)
          setLookup({
            query: search,
            results: response.results || [],
            status: "ready",
          });
      } catch {
        if (!cancelled)
          setLookup({ query: search, results: [], status: "error" });
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, retry]);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    vocabularyService
      .getSearchHistory(userId, 10)
      .then((response) => {
        if (!cancelled) setHistory((response.results || []).slice(0, 5));
      })
      .catch(() => {
        if (!cancelled) setHistory([]);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (selectedWord) detailRef.current?.focus({ preventScroll: true });
      else {
        if (resultsRef.current)
          resultsRef.current.scrollTop = scrollPosition.current;
        inputRef.current?.focus({ preventScroll: true });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [selectedWord]);

  useEffect(() => {
    if (selectedIndex >= 0)
      document
        .getElementById(`${listId}-${selectedIndex}`)
        ?.scrollIntoView({ block: "nearest" });
  }, [selectedIndex, listId]);

  const select = (item: LookupResultItem) => {
    scrollPosition.current = resultsRef.current?.scrollTop || 0;
    setSelectedWord({ id: item.id, word: item.word });
    if (userId)
      void vocabularyService
        .saveSearchHistory(userId, {
          vocabularyId: item.id,
          searchQuery: item.word,
          searchType: item.matchType.toUpperCase(),
        })
        .catch((error) =>
          console.error("Failed to save dictionary history", error),
        );
  };
  const selectHistory = (item: SearchHistoryResponse["results"][0]) => {
    const id = item.vocabularyId || item.clicked_item_id;
    if (!id) return;
    scrollPosition.current = resultsRef.current?.scrollTop || 0;
    setSelectedWord({ id, word: item.searchQuery || item.word || "" });
  };
  const changeQuery = (value: string) => {
    setQuery(value);
    setSelectedIndex(-1);
    scrollPosition.current = 0;
    if (resultsRef.current) resultsRef.current.scrollTop = 0;
  };
  const clearHistory = async () => {
    if (!userId) return;
    try {
      await vocabularyService.clearSearchHistory(userId);
      setHistory([]);
      setSelectedIndex(-1);
    } catch {
      onAction(
        vi
          ? "Không thể xóa lịch sử. Vui lòng thử lại."
          : "Could not clear history. Please try again.",
      );
    }
  };
  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      setSelectedIndex((index) =>
        Math.max(-1, Math.min(options.length - 1, index + direction)),
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (showHistory && selectedIndex >= 0 && history[selectedIndex])
        selectHistory(history[selectedIndex]);
      else if (!showHistory && results.length)
        select(results[selectedIndex >= 0 ? selectedIndex : 0]);
      else if (failed) setRetry((value) => value + 1);
    }
    // Escape bubbles to the one dialog, which owns closing and focus restoration.
  };

  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-[9999] bg-black/50" />
      <Dialog.Content
        className="fixed left-1/2 top-1/2 z-[10000] flex h-[min(38rem,calc(100dvh-2rem))] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-surface shadow-2xl outline-none"
        aria-describedby={hintId}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          inputRef.current?.focus();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (opener.current?.isConnected)
            opener.current.focus({ preventScroll: true });
        }}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-4">
          {selectedWord ? (
            <button
              type="button"
              onClick={() => setSelectedWord(null)}
              className="flex min-h-8 items-center gap-2 rounded-lg text-sm font-medium text-text-secondary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <ArrowLeft size={18} aria-hidden="true" />
              {vi ? "Kết quả tìm kiếm" : "Search results"}
            </button>
          ) : (
            <BookOpen className="text-primary" size={20} aria-hidden="true" />
          )}
          <Dialog.Title
            className={
              selectedWord
                ? "sr-only"
                : "flex-1 text-lg font-semibold text-text-primary"
            }
          >
            {selectedWord
              ? vi
                ? "Chi tiết từ vựng"
                : "Vocabulary details"
              : vi
              ? "Tra từ điển"
              : "Dictionary"}
          </Dialog.Title>
          <Dialog.Close
            aria-label={vi ? "Đóng tra từ điển" : "Close dictionary"}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <X size={18} aria-hidden="true" />
          </Dialog.Close>
        </div>
        <div
          hidden={!!selectedWord}
          className={selectedWord ? "hidden" : "flex min-h-0 flex-1 flex-col"}
        >
          <div className="shrink-0 border-b border-border px-5 py-3">
            <div className="relative">
              <Search
                aria-hidden="true"
                className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-tertiary"
              />
              <input
                ref={inputRef}
                type="text"
                role="combobox"
                aria-autocomplete="list"
                aria-label={
                  vi ? "Tìm từ vựng hoặc cụm từ" : "Search for a word or phrase"
                }
                aria-controls={listId}
                aria-expanded={!selectedWord && options.length > 0}
                aria-activedescendant={
                  selectedIndex >= 0 && options[selectedIndex]
                    ? `${listId}-${selectedIndex}`
                    : undefined
                }
                placeholder={
                  vi
                    ? "Tìm từ vựng hoặc cụm từ..."
                    : "Search for a word or phrase..."
                }
                value={query}
                onChange={(event) => changeQuery(event.target.value)}
                onKeyDown={onKeyDown}
                className="h-11 w-full rounded-xl border border-border bg-background pl-10 pr-10 text-sm text-text-primary placeholder:text-text-tertiary focus:border-primary focus:outline-2 focus:outline-offset-1 focus:outline-primary/30"
              />
              {loading ? (
                <Loader2
                  aria-hidden="true"
                  className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-primary"
                />
              ) : (
                query && (
                  <button
                    type="button"
                    aria-label={vi ? "Xóa từ đang tìm" : "Clear search"}
                    onClick={() => {
                      changeQuery("");
                      inputRef.current?.focus();
                    }}
                    className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-text-tertiary hover:text-text-primary focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                )
              )}
            </div>
          </div>
          <div
            ref={resultsRef}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
            aria-busy={loading}
          >
            {showHistory && history.length > 0 && (
              <div className="flex items-center justify-between px-5 py-3 text-xs text-text-secondary">
                <span className="flex items-center gap-2">
                  <Clock size={14} aria-hidden="true" />
                  {vi ? "Tìm kiếm gần đây" : "Recent searches"}
                </span>
                <button
                  type="button"
                  onClick={clearHistory}
                  className="flex min-h-8 items-center gap-1 rounded px-1 text-text-tertiary hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <Trash2 size={12} aria-hidden="true" />
                  {vi ? "Xóa tất cả" : "Clear all"}
                </button>
              </div>
            )}
            <div
              id={listId}
              role="listbox"
              aria-label={
                showHistory
                  ? vi
                    ? "Tìm kiếm gần đây"
                    : "Recent searches"
                  : vi
                  ? "Kết quả tìm kiếm"
                  : "Search results"
              }
            >
              {showHistory
                ? history.map((item, index) => (
                    <button
                      type="button"
                      role="option"
                      aria-selected={selectedIndex === index}
                      tabIndex={-1}
                      id={`${listId}-${index}`}
                      key={item._id}
                      onClick={() => {
                        setSelectedIndex(index);
                        selectHistory(item);
                      }}
                      className={`flex w-full items-center gap-3 px-5 py-3 text-left text-sm text-text-primary hover:bg-surface-hover ${
                        selectedIndex === index ? "bg-surface-hover" : ""
                      }`}
                    >
                      <Clock
                        size={14}
                        aria-hidden="true"
                        className="shrink-0 text-text-tertiary"
                      />
                      {item.searchQuery || item.word}
                    </button>
                  ))
                : results.map((item, index) => (
                    <button
                      type="button"
                      role="option"
                      aria-selected={selectedIndex === index}
                      tabIndex={-1}
                      id={`${listId}-${index}`}
                      key={item.id}
                      onClick={() => {
                        setSelectedIndex(index);
                        select(item);
                      }}
                      className={`flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-surface-hover ${
                        selectedIndex === index ? "bg-surface-hover" : ""
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-[15px] font-semibold text-text-primary">
                            {item.word}
                          </span>
                          {item.cefr && (
                            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                              {item.cefr}
                            </span>
                          )}
                          {item.matchType === "fuzzy" && (
                            <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-600">
                              {vi ? "Gợi ý" : "Did you mean?"}
                            </span>
                          )}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-text-secondary">
                          {item.pos?.[0] && (
                            <span className="italic text-text-tertiary">
                              {item.pos[0]} ·{" "}
                            </span>
                          )}
                          {item.meaning}
                        </span>
                      </span>
                      {item.ipa && (
                        <span className="shrink-0 font-mono text-xs text-text-tertiary">
                          /{item.ipa}/
                        </span>
                      )}
                    </button>
                  ))}
            </div>
            <div
              role="status"
              aria-live="polite"
              className="px-5 text-center text-sm text-text-secondary"
            >
              {loading && (
                <p className="py-8">{vi ? "Đang tìm kiếm…" : "Searching…"}</p>
              )}
              {failed && (
                <div className="space-y-3 py-8">
                  <p>
                    {vi
                      ? "Chưa tải được kết quả. Vui lòng thử lại."
                      : "Could not load results. Please try again."}
                  </p>
                  <button
                    type="button"
                    onClick={() => setRetry((value) => value + 1)}
                    className="rounded-lg border border-border px-3 py-2 font-medium text-text-primary hover:bg-surface-hover"
                  >
                    {vi ? "Thử lại" : "Try again"}
                  </button>
                </div>
              )}
              {!loading && !failed && search.length >= 2 && !results.length && (
                <p className="py-8">
                  {vi
                    ? `Không tìm thấy kết quả cho “${query}”`
                    : `No results found for “${query}”`}
                </p>
              )}
              {!search && !history.length && (
                <p className="py-8">
                  {vi
                    ? "Nhập một từ hoặc cụm từ để bắt đầu tra cứu."
                    : "Enter a word or phrase to start searching."}
                </p>
              )}
              {search.length === 1 && (
                <p className="py-8">
                  {vi
                    ? "Nhập thêm ít nhất một ký tự để tìm kiếm."
                    : "Enter at least one more character to search."}
                </p>
              )}
            </div>
          </div>
        </div>
        {selectedWord && (
          <div
            ref={detailRef}
            tabIndex={-1}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain outline-none"
          >
            <VocabularyDetailContent
              key={selectedWord.id}
              wordId={selectedWord.id}
              word={selectedWord.word}
              open
              onAction={onAction}
            />
          </div>
        )}
        <p
          id={hintId}
          className="shrink-0 border-t border-border px-5 py-3 text-[11px] text-text-tertiary"
        >
          {selectedWord
            ? vi
              ? "Quay lại để tra từ khác · Esc để đóng"
              : "Go back to search another word · Esc to close"
            : vi
            ? "↑↓ để chọn · Enter để xem chi tiết · Esc để đóng"
            : "↑↓ to select · Enter for details · Esc to close"}
        </p>
      </Dialog.Content>
    </Dialog.Portal>
  );
}
