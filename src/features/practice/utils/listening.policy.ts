/** The server supplies a separate answer budget for each listening group. */
export function listeningTimeState(
  group: { untimed?: boolean; timeSeconds?: number } | undefined,
  spent: number,
  totalSeconds: number,
) {
  const remaining = group?.untimed
    ? 0
    : Math.max(0, Math.ceil((group?.timeSeconds ?? totalSeconds) - Math.max(0, spent)))
  return { remaining, expired: Boolean(group && !group.untimed && remaining <= 0) }
}
