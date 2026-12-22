"use server";

import bcrypt from "bcryptjs";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validatePasswordStrength } from "@/lib/security/password";

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export async function changePasswordAction(input: ChangePasswordInput) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) {
    return { success: false, error: "Your session has ended. Sign in again." };
  }

  const currentPassword = String(input.currentPassword ?? "");
  const newPassword = String(input.newPassword ?? "");
  if (newPassword !== String(input.confirmPassword ?? "")) {
    return { success: false, error: "The two new passwords don't match." };
  }
  const weakness = validatePasswordStrength(newPassword);
  if (weakness) return { success: false, error: weakness };
  if (newPassword === currentPassword) {
    return { success: false, error: "Choose a password you haven't used here before." };
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.status !== "active") {
    return { success: false, error: "This account is inactive. Contact Bumi Charcoal." };
  }
  const ok = await bcrypt.compare(currentPassword, user.password);
  if (!ok) {
    return { success: false, error: "The current password isn't right." };
  }

  const hash = await bcrypt.hash(newPassword, 10);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { password: hash, mustChangePassword: false },
    }),
    prisma.auditLog.create({
      data: { userId: user.id, action: "CHANGE_PASSWORD", entity: "user", entityId: user.id },
    }),
  ]);

  return { success: true };
}
