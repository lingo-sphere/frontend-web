"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import {
  getAutoAdvanceDelay,
  getPracticeAction,
  type PracticeControlState,
} from "../lib/practice-controls";

interface Controls extends PracticeControlState {
  root: RefObject<HTMLDivElement | null>;
  questionId?: string;
  result?: string;
  autoAdvance: boolean;
  error: boolean;
  onNext: () => void;
  onFlip: () => void;
  onAnswer: (answer: string) => void;
}

const overlayOpen = () =>
  !!document.querySelector(
    '[role="dialog"][aria-modal="true"], dialog[open], [role="alertdialog"]',
  );

export function usePracticeControls(controls: Controls) {
  const latest = useRef(controls);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    latest.current = controls;
  });

  useEffect(() => {
    const onVisibility = () => setVisible(!document.hidden);
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || document.hidden || overlayOpen()) return;
      const current = latest.current;
      const target = event.target instanceof Element ? event.target : null;
      if (
        target &&
        target !== document.body &&
        !current.root.current?.contains(target)
      )
        return;
      const action = getPracticeAction(
        {
          key: event.key,
          repeat: event.repeat,
          composing: event.isComposing,
          modified: event.altKey || event.ctrlKey || event.metaKey,
          editing: !!target?.closest(
            'input, textarea, select, [contenteditable]:not([contenteditable="false"])',
          ),
          interactive: !!target?.closest(
            'button:not(:disabled), a[href], [role="button"]:not([aria-disabled="true"]), input[type="checkbox"]:not(:disabled), input[type="radio"]:not(:disabled), select:not(:disabled)',
          ),
        },
        current,
      );
      if (!action) return;
      event.preventDefault();
      if (action.type === "next") current.onNext();
      else if (action.type === "flip") current.onFlip();
      else current.onAnswer(action.answer);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const {
    mode,
    result,
    feedback,
    busy,
    paused,
    error,
    autoAdvance,
    questionId,
  } = controls;
  useEffect(() => {
    const delay = getAutoAdvanceDelay(mode, result || "", autoAdvance);
    if (!feedback || busy || paused || error || !visible || delay === null)
      return;
    const timer = setTimeout(() => {
      if (!document.hidden && !overlayOpen()) latest.current.onNext();
    }, delay);
    return () => clearTimeout(timer);
  }, [
    mode,
    result,
    feedback,
    busy,
    paused,
    error,
    autoAdvance,
    questionId,
    visible,
  ]);
}
