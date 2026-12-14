export function scheduleDate(updatedAt: number | null, now = Date.now()) {
  const formatter = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit' });
  const stale = updatedAt !== null && formatter.format(updatedAt) !== formatter.format(now);
  return {
    stale,
    label: new Intl.DateTimeFormat('pl-PL', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Warsaw' }).format(updatedAt ?? now),
  };
}
