"use client";

import {
  useEffect,
  useRef,
  useSyncExternalStore,
  type RefObject,
  type PointerEvent,
  type MouseEvent,
} from "react";
import { getPracticeSwipe, type SwipePoint } from "../lib/practice-swipe";

const query = "(max-width: 639px), (max-width: 1023px) and (pointer: coarse)";
const subscribe = (callback: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
};
const snapshot = () => window.matchMedia(query).matches;
const serverSnapshot = () => false;

export function useMobilePractice({
  root,
  blocked,
  onPrevious,
  onNext,
}: {
  root: RefObject<HTMLDivElement | null>;
  blocked: boolean;
  onPrevious: () => void;
  onNext: () => void;
}) {
  const isMobile = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const start = useRef<(SwipePoint & { id: number }) | null>(null);
  const suppressClickUntil = useRef(0);

  useEffect(() => {
    if (!isMobile) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const viewport = window.visualViewport;
    const styledRoots = new Set<HTMLElement>();
    const updateHeight = () => {
      const element = root.current;
      if (!element) return;
      styledRoots.add(element);
      element.style.setProperty(
        "--practice-height",
        `${viewport?.height ?? window.innerHeight}px`,
      );
      element.style.setProperty(
        "--practice-top",
        `${viewport?.offsetTop ?? 0}px`,
      );
    };
    updateHeight();
    viewport?.addEventListener("resize", updateHeight);
    viewport?.addEventListener("scroll", updateHeight);
    window.addEventListener("resize", updateHeight);
    return () => {
      document.body.style.overflow = previousOverflow;
      viewport?.removeEventListener("resize", updateHeight);
      viewport?.removeEventListener("scroll", updateHeight);
      window.removeEventListener("resize", updateHeight);
      for (const element of styledRoots) {
        element.style.removeProperty("--practice-height");
        element.style.removeProperty("--practice-top");
      }
    };
  }, [isMobile, root]);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    start.current = null;
    if (
      !isMobile ||
      blocked ||
      event.pointerType !== "touch" ||
      !event.isPrimary
    )
      return;
    // Keep browser edge navigation, form editing and controls native.
    if (
      event.clientX < 24 ||
      event.clientX > window.innerWidth - 24 ||
      (event.target instanceof Element &&
        event.target.closest(
          'button, a, input, textarea, select, [contenteditable]:not([contenteditable="false"])',
        ))
    )
      return;
    start.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      time: event.timeStamp,
    };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!start.current || start.current.id !== event.pointerId) return;
    if (
      getPracticeSwipe(start.current, {
        x: event.clientX,
        y: event.clientY,
        time: event.timeStamp,
      })
    ) {
      suppressClickUntil.current = Date.now() + 400;
    }
  };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const origin = start.current;
    start.current = null;
    if (!origin || origin.id !== event.pointerId || blocked) return;
    const direction = getPracticeSwipe(origin, {
      x: event.clientX,
      y: event.clientY,
      time: event.timeStamp,
    });
    if (!direction || window.getSelection()?.toString()) return;
    suppressClickUntil.current = Date.now() + 400;
    if (direction === "next") onNext();
    else onPrevious();
  };
  const onClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if (Date.now() < suppressClickUntil.current) {
      event.preventDefault();
      event.stopPropagation();
    }
  };
  return {
    isMobile,
    swipeHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: () => {
        start.current = null;
      },
      onClickCapture,
    },
  };
}
