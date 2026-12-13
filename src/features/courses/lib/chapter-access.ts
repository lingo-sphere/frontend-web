type ModuleAccess = { status?: string; next_chapter_unlocked_at?: string | Date }

/** Assessment results may change; access already granted to this learner remains available. */
export function hasGrantedChapterAccess(current?: ModuleAccess, previous?: ModuleAccess): boolean {
  if (['IN_PROGRESS', 'COMPLETED', 'SKIPPED_BY_CHALLENGE'].includes(current?.status || '')) return true
  const granted = previous?.next_chapter_unlocked_at
  return Boolean(granted && Number.isFinite(new Date(granted).getTime()))
}
