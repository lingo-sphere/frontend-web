"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  courseService,
  type SpeakingSubmissionResponse,
} from "../services/course.service";
import { writeSkillDraft } from "@/features/practice/lib/skill-draft";

const pending = (result?: SpeakingSubmissionResponse) =>
  ["PENDING", "PROCESSING", "REVIEW_REQUIRED", "WAITING_TEACHER", "TEACHER_GRADING"].includes(result?.status || "");

/** Restores a server-owned submission and follows its grade without resubmitting audio/text. */
export function useCourseSkillGrading({
  courseId,
  sessionId,
  skill,
  initialResult,
  onResult,
}: {
  courseId: string;
  sessionId: string | null;
  skill: "SPEAKING" | "WRITING";
  initialResult?: SpeakingSubmissionResponse;
  onResult?: (result: SpeakingSubmissionResponse) => void;
}) {
  const [localResult, setLocalResult] = useState<SpeakingSubmissionResponse>();
  const result =
    initialResult?.status === "TEACHER_REVIEWED"
      ? initialResult
      : localResult || initialResult;
  const callbacks = useRef(onResult);
  const mounted = useRef(true);
  const generation = useRef(0);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    callbacks.current = onResult;
  });
  const publishResult = useCallback((value: SpeakingSubmissionResponse) => {
    if (!mounted.current) return;
    generation.current++;
    setLocalResult(value);
    callbacks.current?.(value);
  }, []);

  useEffect(() => {
    if (!sessionId) return;
    let active = true;
    const startedAt = generation.current;
    void courseService
      .getSkillSubmission(courseId, sessionId, skill)
      .then((value) => {
        if (active && generation.current === startedAt) publishResult(value);
      })
      .catch(() => {
        /* A new attempt has no submission yet. Draft remains editable. */
      });
    return () => {
      active = false;
    };
  }, [courseId, sessionId, skill, publishResult]);

  const processing = pending(result);
  useEffect(() => {
    if (
      sessionId &&
      ["AI_GRADED", "TEACHER_REVIEWED"].includes(result?.status || "")
    ) {
      void writeSkillDraft(
        `course-${skill.toLowerCase()}:${sessionId}`,
        undefined,
      ).catch(() => {});
    }
  }, [sessionId, skill, result?.status]);
  useEffect(() => {
    if (!processing || !sessionId) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const value = await courseService.getSkillSubmission(
          courseId,
          sessionId,
          skill,
        );
        if (!active) return;
        publishResult(value);
        if (!pending(value)) return;
      } catch {
        /* A network failure does not unlock or replace a frozen submission. */
      }
      if (active)
        timer = setTimeout(
          () => void poll(),
          ["REVIEW_REQUIRED", "WAITING_TEACHER", "TEACHER_GRADING"].includes(result?.status || "") ? 15000 : 3000,
        );
    };
    timer = setTimeout(() => void poll(), 1000);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [courseId, sessionId, skill, processing, result?.status, publishResult]);

  return { result, processing, publishResult };
}
