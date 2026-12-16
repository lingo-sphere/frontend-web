export const PRACTICE_FOREGROUND_GRADING_MS = 60_000
export const WRITING_FOREGROUND_GRADING_MS = 15_000
export const SPEAKING_FOREGROUND_GRADING_MS = 240_000

type GradeResponse = Record<string, unknown>
const isPending = (value: GradeResponse) =>
  ['PENDING', 'PROCESSING'].includes(String(value.status))

/** Wait only for the saved submission's result. Timeout or abort never resubmits or cancels grading. */
export async function waitForPracticeGrade(
  saved: GradeResponse,
  poll: () => Promise<GradeResponse>,
  timeoutMs = PRACTICE_FOREGROUND_GRADING_MS,
  options: {
    intervalMs?: number
    onProgress?: (value: GradeResponse) => void
    signal?: AbortSignal
  } = {}
): Promise<GradeResponse> {
  if (!isPending(saved) || options.signal?.aborted) return saved
  let stopped = false
  let latest = saved
  let attempts = 0
  let deadlineTimer: ReturnType<typeof setTimeout> | undefined
  let delayTimer: ReturnType<typeof setTimeout> | undefined
  let releaseDelay: (() => void) | undefined
  let resolveStop: ((value: GradeResponse) => void) | undefined
  const stopWaiting = () => {
    if (stopped) return
    stopped = true
    if (delayTimer) clearTimeout(delayTimer)
    releaseDelay?.()
    resolveStop?.(latest)
  }
  const stopPromise = new Promise<GradeResponse>((resolve) => {
    resolveStop = resolve
    deadlineTimer = setTimeout(stopWaiting, timeoutMs)
  })
  options.signal?.addEventListener('abort', stopWaiting, { once: true })
  const observe = async () => {
    while (!stopped) {
      try {
        const value = await poll()
        if (stopped) break
        options.onProgress?.(value)
        const result = (value.attempt || value) as GradeResponse
        if (value.status === 'FAILED' || (result._id && Number.isFinite(result.overall_score))) return value
        if (isPending(value)) latest = { ...value, request_id: saved.request_id }
        // An incomplete/unknown response is not a grade; retain the saved pending request.
      } catch {
        // Input is already persisted. Transient polling failures do not unlock or resubmit it.
      }
      if (stopped) break
      attempts += 1
      const intervalMs = options.intervalMs ?? (attempts <= 8 ? 800 : 1500)
      await new Promise<void>((resolve) => {
        releaseDelay = resolve
        delayTimer = setTimeout(resolve, intervalMs)
      })
    }
    return latest
  }
  try {
    return await Promise.race([observe(), stopPromise])
  } finally {
    stopped = true
    options.signal?.removeEventListener('abort', stopWaiting)
    if (deadlineTimer) clearTimeout(deadlineTimer)
    if (delayTimer) clearTimeout(delayTimer)
    releaseDelay?.()
  }
}
