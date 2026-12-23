const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function dateParts(date: string): { month: string; day: string } {
  const [, m, d] = date.split('-');
  return { month: MONTHS[Number(m) - 1] ?? '', day: String(Number(d)) };
}

export function prettyDate(date: string): string {
  const { month, day } = dateParts(date);
  return `${month} ${day}`;
}

export function prettySubject(id: string): string {
  return id
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0]![0]! + (parts.length > 1 ? parts[parts.length - 1]![0]! : '')).toUpperCase();
}
