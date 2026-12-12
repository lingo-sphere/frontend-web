interface ExamClockSession {
  status: string
  submitted_at?: string | null
}

/** Grading time never consumes the learner's remaining exam time. */
export function resolveExamClock(
  expiresAt: string | null | undefined,
  totalSeconds: number,
  now: number,
  session?: ExamClockSession,
) {
  const stopped = Boolean(session && session.status !== 'IN_PROGRESS')
  const parsedDeadline = expiresAt ? new Date(expiresAt).getTime() : Number.NaN
  const deadline = Number.isFinite(parsedDeadline) ? parsedDeadline : now + totalSeconds * 1000
  const submittedAt = session?.submitted_at ? new Date(session.submitted_at).getTime() : Number.NaN
  // Legacy submissions without a timestamp still stop, without inventing time left.
  const anchor = stopped ? submittedAt : now
  const remaining = Number.isFinite(anchor)
    ? Math.min(totalSeconds, Math.max(0, Math.ceil((deadline - anchor) / 1000)))
    : 0
  return { remaining, deadlineMs: stopped ? null : deadline, stopped }
}
