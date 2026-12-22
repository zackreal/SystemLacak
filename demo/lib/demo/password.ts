/** Sama dengan validatePasswordStrength di lib/security/password.ts, tanpa node:crypto. */
export function validatePasswordStrength(pw: string): string | null {
  if (pw.length < 10) return "Use at least 10 characters.";
  if (pw.length > 128) return "Keep it under 128 characters.";
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return "Mix letters and numbers.";
  return null;
}
