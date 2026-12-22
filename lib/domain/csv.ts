/** Escape sel CSV dan netralkan injeksi formula Excel (=, +, -, @, tab, CR di awal). */
export function escapeCsvCell(val: unknown): string {
  let s = String(val ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}
