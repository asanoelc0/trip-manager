/**
 * Shared by the timeline graph and other day-oriented UI so both show the
 * same "8月1日" / "2日" / "3日" style label (month+day only on the 1st of a
 * month, year prefix only when it differs from currentYear).
 */
export function formatDayLabel(dateStr: string, currentYear: number): string {
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);
  const day = parseInt(dayStr, 10);

  if (day !== 1) {
    return `${day}日`;
  }
  const yearPrefix = year !== currentYear ? `${year}年` : '';
  return `${yearPrefix}${month}月${day}日`;
}
