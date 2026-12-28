const dayFormat = new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' });
const monthFormat = new Intl.DateTimeFormat('en', { year: 'numeric', month: 'long', timeZone: 'UTC' });

export function displayDate(date: string) {
  return dayFormat.format(new Date(`${date}T00:00:00Z`));
}

export function displayEventDate(date: string) {
  return date.length === 7 ? monthFormat.format(new Date(date)) : displayDate(date);
}
