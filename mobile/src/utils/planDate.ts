/** Shift a YYYY-MM-DD plan date by `days` (UTC arithmetic, so no DST/timezone drift). */
export function addDaysToPlanDate(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().split('T')[0];
}
