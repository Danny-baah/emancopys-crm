import { z } from "zod";
import { Role } from "@/lib/generated/prisma/enums";

export const employeeCreateSchema = z
  .object({
    name: z.string().min(2, "Name must be at least 2 characters").trim(),
    email: z
      .string()
      .email("Please enter a valid corporate email address")
      .toLowerCase()
      .trim(),
    phone: z.string().trim().optional().or(z.literal("")),
    jobTitle: z.string().trim().optional().or(z.literal("")),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters long")
      .max(100, "Password cannot exceed 100 characters"),
    confirmPassword: z
      .string()
      .min(8, "Confirm password must be at least 8 characters long")
      .max(100, "Password cannot exceed 100 characters"),
    role: z.nativeEnum(Role).default(Role.EMPLOYEE),
    isActive: z.boolean().default(true),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type EmployeeCreateFormValues = z.infer<typeof employeeCreateSchema>;

export const employeeUpdateSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").trim(),
  email: z
    .string()
    .email("Please enter a valid corporate email address")
    .toLowerCase()
    .trim(),
  phone: z.string().trim().optional().or(z.literal("")),
  jobTitle: z.string().trim().optional().or(z.literal("")),
  role: z.nativeEnum(Role),
  isActive: z.boolean(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters long")
    .max(100, "Password cannot exceed 100 characters")
    .optional()
    .or(z.literal("")),
});

export type EmployeeUpdateFormValues = z.infer<typeof employeeUpdateSchema>;

export const resetPasswordSchema = z
  .object({
    employeeId: z.string().min(1, "Employee ID is required"),
    temporaryPassword: z
      .string()
      .min(8, "Temporary password must be at least 8 characters long")
      .max(100, "Password cannot exceed 100 characters"),
    confirmPassword: z
      .string()
      .min(8, "Confirm password must be at least 8 characters long")
      .max(100, "Password cannot exceed 100 characters"),
  })
  .refine((data) => data.temporaryPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export const mandatoryChangePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Please enter your temporary password"),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters long")
      .max(100, "Password cannot exceed 100 characters"),
    confirmNewPassword: z
      .string()
      .min(8, "Confirm password must be at least 8 characters long")
      .max(100, "Password cannot exceed 100 characters"),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: "New passwords do not match",
    path: ["confirmNewPassword"],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "New password must be different from the temporary password",
    path: ["newPassword"],
  });

export type MandatoryChangePasswordFormValues = z.infer<
  typeof mandatoryChangePasswordSchema
>;
