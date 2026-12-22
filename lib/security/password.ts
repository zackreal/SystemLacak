import { randomBytes } from "node:crypto";

/** Password sementara 12 karakter untuk akun baru. Ditampilkan sekali ke Admin, wajib diganti saat login pertama. */
export function generateTempPassword(): string {
  return randomBytes(9).toString("base64url");
}

/** Mengembalikan pesan error bila password lemah, atau null bila cukup kuat. */
export function validatePasswordStrength(pw: string): string | null {
  if (pw.length < 10) return "Use at least 10 characters.";
  if (pw.length > 128) return "Keep it under 128 characters.";
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return "Mix letters and numbers.";
  return null;
}
