export function gradingJobsRefreshInterval(rows: readonly { status: string; support_status?: string }[] | undefined): 5000 | false {
  if (!rows) return 5000
  return rows.some(row => ['PENDING', 'PROCESSING'].includes(row.status) || ['REQUESTED', 'CLAIMED'].includes(row.support_status || '')) ? 5000 : false
}
