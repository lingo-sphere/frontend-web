// Điều phối khóa làm mới token giữa nhiều tab trình duyệt tránh race condition.
const LOCK_TTL_MS = 10000
const POLL_INTERVAL_MS = 120
const MAX_WAIT_MS = 10000

async function acquireFallbackStorageLock<T>(
  lockKey: string,
  task: () => Promise<T>,
): Promise<T> {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return task()
  }

  const ownerId = `${Date.now()}_${Math.random().toString(36).slice(2)}`
  const deadline = Date.now() + MAX_WAIT_MS

  while (Date.now() < deadline) {
    const rawExisting = window.localStorage.getItem(lockKey)
    let isLockedByOther = false

    if (rawExisting) {
      try {
        const parsed = JSON.parse(rawExisting) as { owner?: string; expiresAt?: number }
        if (parsed.owner && parsed.owner !== ownerId && typeof parsed.expiresAt === 'number' && parsed.expiresAt > Date.now()) {
          isLockedByOther = true
        }
      } catch {
        isLockedByOther = false
      }
    }

    if (!isLockedByOther) {
      window.localStorage.setItem(
        lockKey,
        JSON.stringify({ owner: ownerId, expiresAt: Date.now() + LOCK_TTL_MS }),
      )
      try {
        return await task()
      } finally {
        try {
          const current = window.localStorage.getItem(lockKey)
          if (current && current.includes(ownerId)) {
            window.localStorage.removeItem(lockKey)
          }
        } catch {
          void 0
        }
      }
    }

    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS))
  }

  return task()
}

export async function coordinateTokenRefresh(
  lockName: string,
  failedAccessToken: string | null,
  readLatestAccessToken: () => string | null,
  executeRefresh: () => Promise<string | null>,
): Promise<string | null> {
  const runInsideLock = async (): Promise<string | null> => {
    const latestToken = readLatestAccessToken()
    if (latestToken && failedAccessToken && latestToken !== failedAccessToken) {
      return latestToken
    }
    return executeRefresh()
  }

  if (typeof navigator !== 'undefined' && navigator.locks && typeof navigator.locks.request === 'function') {
    return navigator.locks.request(lockName, runInsideLock)
  }

  return acquireFallbackStorageLock(`${lockName}_mutex`, runInsideLock)
}
