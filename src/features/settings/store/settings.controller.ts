// Bộ điều khiển đồng bộ cài đặt tài khoản chống race condition, gộp thay đổi và tuần tự hóa PUT.
import type { SettingsUiState } from '@/features/settings/lib/user.settings'

export interface SettingsSnapshot {
  userId: string | null
  data: SettingsUiState | null
  status: 'idle' | 'loading' | 'ready' | 'error'
  saving: boolean
  refreshing: boolean
  error: string | null
  lastSyncedAt: number | null
}

export interface SettingsTransport {
  load: () => Promise<SettingsUiState>
  save: (patch: Partial<SettingsUiState>) => Promise<unknown>
  enableMasterNotifications?: () => Promise<unknown>
  onSaved?: (patch: Partial<SettingsUiState>) => void
}

export class SettingsController {
  private snapshot: SettingsSnapshot = {
    userId: null,
    data: null,
    status: 'idle',
    saving: false,
    refreshing: false,
    error: null,
    lastSyncedAt: null,
  }
  private listeners = new Set<() => void>()
  private generation = 0
  private revision = 0
  private pending: Partial<SettingsUiState> = {}
  private confirmed: SettingsUiState | null = null
  private timer: ReturnType<typeof setTimeout> | null = null
  private loadingPromise: Promise<void> | null = null
  private flushing = false

  constructor(private readonly transport: SettingsTransport) {}

  getSnapshot = (): SettingsSnapshot => this.snapshot

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  private publish(patch: Partial<SettingsSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...patch }
    this.listeners.forEach((listener) => listener())
  }

  setAccount = (userId: string | null): void => {
    if (userId === this.snapshot.userId) return
    this.generation++
    this.revision++
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
    this.pending = {}
    this.confirmed = null
    this.loadingPromise = null
    this.flushing = false
    this.publish({
      userId,
      data: null,
      status: 'idle',
      saving: false,
      refreshing: false,
      error: null,
      lastSyncedAt: null,
    })
  }

  load = (options?: { background?: boolean }): Promise<void> => {
    if (!this.snapshot.userId || this.snapshot.saving) return Promise.resolve()
    if (this.loadingPromise) return this.loadingPromise

    const isBackground = Boolean(options?.background && this.confirmed !== null)
    const generation = this.generation
    const revision = this.revision

    if (isBackground) {
      this.publish({ refreshing: true })
    } else {
      this.publish({ status: 'loading', error: null })
    }

    const task = this.transport
      .load()
      .then((data) => {
        if (generation !== this.generation || revision !== this.revision) return
        this.confirmed = data
        this.publish({
          data,
          status: 'ready',
          refreshing: false,
          error: null,
          lastSyncedAt: Date.now(),
        })
      })
      .catch((error: unknown) => {
        if (generation !== this.generation || revision !== this.revision) return
        const message =
          error instanceof Error ? error.message : 'Settings unavailable'
        if (isBackground && this.confirmed) {
          this.publish({ refreshing: false })
          return
        }
        this.publish({
          status: 'error',
          refreshing: false,
          error: message,
        })
      })
      .finally(() => {
        if (generation === this.generation) {
          this.loadingPromise = null
        }
      })

    this.loadingPromise = task
    return task
  }

  update = (patch: Partial<SettingsUiState>): void => {
    if (!this.snapshot.data || this.snapshot.status !== 'ready') return
    this.revision++
    this.pending = { ...this.pending, ...patch }
    this.publish({
      data: { ...this.snapshot.data, ...patch },
      saving: true,
      error: null,
    })

    if (!this.flushing && !this.timer) {
      this.timer = setTimeout(() => {
        this.timer = null
        void this.flush(this.generation)
      }, 180)
    }
  }

  enableMasterNotifications = async (): Promise<boolean> => {
    if (
      !this.transport.enableMasterNotifications ||
      !this.snapshot.userId ||
      !this.snapshot.data
    ) {
      return false
    }
    const generation = this.generation
    this.revision++
    this.publish({ saving: true, error: null })
    try {
      await this.transport.enableMasterNotifications()
      if (generation !== this.generation) return false
      if (this.confirmed) {
        this.confirmed = { ...this.confirmed, allNotificationsEnabled: true }
      }
      this.publish({
        data: this.snapshot.data
          ? { ...this.snapshot.data, allNotificationsEnabled: true }
          : null,
        saving: false,
        status: 'ready',
        error: null,
        lastSyncedAt: Date.now(),
      })
      this.transport.onSaved?.({ allNotificationsEnabled: true })
      return true
    } catch (error: unknown) {
      if (generation !== this.generation) return false
      this.publish({
        saving: false,
        status: 'error',
        error:
          error instanceof Error
            ? error.message
            : 'Could not enable notifications',
      })
      return false
    }
  }

  flushPending = (): void => {
    if (!this.timer) return
    clearTimeout(this.timer)
    this.timer = null
    void this.flush(this.generation)
  }

  private async flush(generation: number): Promise<void> {
    if (this.flushing) return
    this.flushing = true
    try {
      while (
        generation === this.generation &&
        Object.keys(this.pending).length > 0
      ) {
        const patch = this.pending
        this.pending = {}
        try {
          await this.transport.save(patch)
          if (generation !== this.generation) return
          if (this.confirmed) {
            this.confirmed = { ...this.confirmed, ...patch }
          }
          this.transport.onSaved?.(patch)
          this.publish({
            data: this.confirmed
              ? { ...this.confirmed, ...this.pending }
              : null,
            lastSyncedAt: Date.now(),
          })
        } catch (error: unknown) {
          if (generation !== this.generation) return
          this.pending = {}
          this.publish({
            data: this.confirmed,
            status: 'error',
            saving: false,
            error:
              error instanceof Error ? error.message : 'Settings not saved',
          })
          return
        }
      }
      if (generation === this.generation) {
        this.publish({ saving: false })
      }
    } finally {
      if (generation === this.generation) {
        this.flushing = false
      }
    }
  }
}
