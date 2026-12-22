/**
 * Format tanggal dengan zona waktu eksplisit, sehingga server dan browser
 * menghasilkan teks yang sama (tidak ada hydration mismatch).
 * Data disimpan UTC; tampilan internal memakai WIB.
 */
export const APP_TZ = "Asia/Jakarta";
const LOCALE = "en-GB";

export function formatDate(value: string | Date, timeZone: string = APP_TZ): string {
  return new Intl.DateTimeFormat(LOCALE, { day: "2-digit", month: "short", year: "numeric", timeZone }).format(new Date(value));
}

export function formatDayMonth(value: string | Date, timeZone: string = APP_TZ): string {
  return new Intl.DateTimeFormat(LOCALE, { day: "2-digit", month: "short", timeZone }).format(new Date(value));
}

export function formatDateTime(value: string | Date, timeZone: string = APP_TZ): string {
  const s = new Intl.DateTimeFormat(LOCALE, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone,
  }).format(new Date(value));
  return `${s} ${timeZone === APP_TZ ? "WIB" : timeZone}`;
}

/** Nilai untuk <input type="datetime-local"> dalam WIB. */
export function toWibInputValue(value: Date = new Date()): string {
  const wib = new Date(value.getTime() + 7 * 3_600_000);
  return wib.toISOString().slice(0, 16);
}

/** Kebalikan toWibInputValue: "2026-12-07T09:30" (WIB) → Date UTC. */
export function fromWibInputValue(value: string): Date {
  return new Date(`${value}:00+07:00`);
}
