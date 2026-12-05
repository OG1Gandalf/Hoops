import { addDays, format, parseISO, subDays } from "date-fns";

/** Today's date (YYYY-MM-DD) and hour (0-23) in the given IANA timezone. */
export function nowInTimeZone(timeZone: string, now: Date = new Date()): { today: string; hour: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return { today: `${get("year")}-${get("month")}-${get("day")}`, hour: Number(get("hour")) };
}

/** First and last day (YYYY-MM-DD) of the week containing `today`. weekStartsOn: 0 = Sun ... 6 = Sat. */
export function weekRange(today: string, weekStartsOn: number): { start: string; end: string } {
  const date = parseISO(today);
  const offset = (date.getDay() - weekStartsOn + 7) % 7;
  const start = subDays(date, offset);
  return { start: format(start, "yyyy-MM-dd"), end: format(addDays(start, 6), "yyyy-MM-dd") };
}

export function greetingFor(hour: number): { text: string; emoji: string } {
  if (hour < 5) return { text: "Burning the midnight oil", emoji: "🦉" };
  if (hour < 12) return { text: "Good morning", emoji: "☀️" };
  if (hour < 17) return { text: "Good afternoon", emoji: "🌤️" };
  if (hour < 21) return { text: "Good evening", emoji: "🌆" };
  return { text: "Good night", emoji: "🌙" };
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
