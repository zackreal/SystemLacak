"use client";

import { validatePasswordStrength } from "@/lib/demo/password";
import { currentUser, hashPassword, mutate } from "@/lib/demo/store";

export interface ChangePasswordInput { currentPassword: string; newPassword: string; confirmPassword: string }

export async function changePasswordAction(input: ChangePasswordInput): Promise<{ success: boolean; error?: string }> {
  const user = currentUser();
  if (!user) return { success: false, error: "Your session has ended. Sign in again." };
  if (!user.passwordHash) return { success: false, error: "The shared demo accounts keep their password." };
  if (input.newPassword !== input.confirmPassword) return { success: false, error: "The two new passwords don't match." };
  const weakness = validatePasswordStrength(input.newPassword);
  if (weakness) return { success: false, error: weakness };
  if (input.newPassword === input.currentPassword) return { success: false, error: "Choose a password you haven't used here before." };
  if ((await hashPassword(input.currentPassword)) !== user.passwordHash) return { success: false, error: "The current password isn't right." };
  const next = await hashPassword(input.newPassword);
  mutate((s) => {
    const u = s.users.find((x) => x.id === user.id)!;
    u.passwordHash = next;
    u.mustChangePassword = false;
  });
  return { success: true };
}
