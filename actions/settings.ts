"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth-utils";
import { logAudit } from "@/lib/audit";
import { AuditAction, Role } from "@/lib/generated/prisma/enums";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {
    // Ignore outside request
  }
}

export async function getUserSettings() {
  const authUser = await requireAuth();

  const user = await prisma.user.findUnique({
    where: { id: authUser.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      phone: true,
      jobTitle: true,
      organization: true,
      lastLoginAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new Error("USER_NOT_FOUND");
  }

  return user;
}

export async function updateProfile(data: {
  name: string;
  phone?: string | null;
  jobTitle?: string | null;
}) {
  const authUser = await requireAuth();

  if (!data.name || data.name.trim().length === 0) {
    return { success: false, error: "Name is required" };
  }

  try {
    const updated = await prisma.user.update({
      where: { id: authUser.id },
      data: {
        name: data.name.trim(),
        phone: data.phone?.trim() || null,
        jobTitle: data.jobTitle?.trim() || null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        jobTitle: true,
        organization: true,
      },
    });

    await logAudit({
      userId: authUser.id,
      action: AuditAction.UPDATE,
      entityType: "EMPLOYEE",
      entityId: authUser.id,
      entityName: updated.name,
      details: `User ${updated.name} (${updated.email}) updated their profile details in Settings`,
      metadata: {
        name: updated.name,
        phone: updated.phone,
        jobTitle: updated.jobTitle,
      },
    });

    safeRevalidate("/settings");
    safeRevalidate("/dashboard");

    return { success: true, user: updated };
  } catch (error) {
    console.error("Failed to update profile:", error);
    return { success: false, error: "Failed to update profile" };
  }
}

export async function updatePassword(data: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}) {
  const authUser = await requireAuth();

  if (!data.currentPassword) {
    return { success: false, error: "current_password_required" };
  }

  if (!data.newPassword || data.newPassword.length < 8) {
    return { success: false, error: "password_too_short" };
  }

  if (data.newPassword !== data.confirmPassword) {
    return { success: false, error: "passwords_mismatch" };
  }

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: { id: true, name: true, email: true, passwordHash: true },
    });

    if (!dbUser) {
      return { success: false, error: "user_not_found" };
    }

    const matches = await bcrypt.compare(data.currentPassword, dbUser.passwordHash);
    if (!matches) {
      return { success: false, error: "incorrect_current_password" };
    }

    const saltRounds = 12;
    const newPasswordHash = await bcrypt.hash(data.newPassword, saltRounds);

    await prisma.user.update({
      where: { id: authUser.id },
      data: {
        passwordHash: newPasswordHash,
        mustChangePassword: false,
      },
    });

    await logAudit({
      userId: authUser.id,
      action: AuditAction.UPDATE,
      entityType: "EMPLOYEE",
      entityId: authUser.id,
      entityName: dbUser.name,
      details: `User ${dbUser.name} (${dbUser.email}) changed their password in Settings`,
      metadata: { action: "PASSWORD_CHANGED" },
    });

    safeRevalidate("/settings");
    return { success: true };
  } catch (error) {
    console.error("Failed to change password:", error);
    return { success: false, error: "failed_to_change_password" };
  }
}

export async function updateCompanyDetails(data: {
  organizationName: string;
}) {
  const authUser = await requireAuth();

  if (authUser.role !== Role.ADMIN) {
    return { success: false, error: "Only administrators can update company information" };
  }

  if (!data.organizationName || data.organizationName.trim().length === 0) {
    return { success: false, error: "Company name is required" };
  }

  try {
    const orgName = data.organizationName.trim();

    await prisma.user.update({
      where: { id: authUser.id },
      data: {
        organization: orgName,
      },
    });

    await logAudit({
      userId: authUser.id,
      action: AuditAction.UPDATE,
      entityType: "EMPLOYEE",
      entityId: authUser.id,
      entityName: orgName,
      details: `Admin ${authUser.name} updated organization name to ${orgName}`,
      metadata: { organization: orgName },
    });

    safeRevalidate("/settings");
    safeRevalidate("/dashboard");

    return { success: true };
  } catch (error) {
    console.error("Failed to update company details:", error);
    return { success: false, error: "Failed to update company details" };
  }
}
