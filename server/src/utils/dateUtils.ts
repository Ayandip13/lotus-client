/**
 * Returns true if the given date is strictly before today (00:00:00 Asia/Kolkata).
 * Used to prevent deletion of past business records for audit integrity.
 */
export const isPastDate = (date: Date | string): boolean => {
  const targetTime = new Date(date).getTime();
  if (Number.isNaN(targetTime)) return false;

  const kolkataDateStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  const startOfTodayKolkata = new Date(`${kolkataDateStr}T00:00:00+05:30`).getTime();
  return targetTime < startOfTodayKolkata;
};

