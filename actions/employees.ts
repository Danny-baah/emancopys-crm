"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  requireAdmin,
  requireAuth,
  type AuthenticatedUser,
} from "@/lib/auth-utils";
import {
  employeeCreateSchema,
  employeeUpdateSchema,
  resetPasswordSchema,
  mandatoryChangePasswordSchema,
  type EmployeeCreateFormValues,
  type EmployeeUpdateFormValues,
  type ResetPasswordFormValues,
  type MandatoryChangePasswordFormValues,
} from "@/lib/validations/employees";
import { logAudit } from "@/lib/audit";
import { Prisma } from "@/lib/generated/prisma/client";
import { Role, AuditAction, SalesStatus } from "@/lib/generated/prisma/enums";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {
    // Ignore outside active request
  }
}

export interface GetEmployeesParams {
  search?: string;
  role?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

export async function getEmployees(
  {
    search = "",
    role = "",
    isActive,
    page = 1,
    limit = 20,
  }: GetEmployeesParams = {},
  userContext?: AuthenticatedUser
) {
  await (userContext ? Promise.resolve() : requireAdmin());

  const take = Math.max(1, Math.min(100, limit));
  const skip = (Math.max(1, page) - 1) * take;

  const whereClause: Prisma.UserWhereInput = {};

  if (isActive !== undefined) {
    whereClause.isActive = isActive;
  }

  if (role && role !== "ALL" && Object.values(Role).includes(role as Role)) {
    whereClause.role = role as Role;
  }

  if (search.trim()) {
    const term = search.trim();
    whereClause.OR = [
      { name: { contains: term, mode: "insensitive" } },
      { email: { contains: term, mode: "insensitive" } },
      { phone: { contains: term, mode: "insensitive" } },
      { jobTitle: { contains: term, mode: "insensitive" } },
    ];
  }

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const hasFilter = Boolean(
    search.trim() || (role && role !== "ALL") || isActive !== undefined
  );

  // Execute queries cleanly to prevent connection pool exhaustion on serverless Postgres
  const totalCount = await prisma.user.count();
  const activeCount = await prisma.user.count({ where: { isActive: true } });
  const inactiveCount = Math.max(0, totalCount - activeCount);
  const recentlyAddedCount = await prisma.user.count({
    where: { createdAt: { gte: thirtyDaysAgo } },
  });

  const filteredCount = hasFilter
    ? await prisma.user.count({ where: whereClause })
    : totalCount;

  const users = await prisma.user.findMany({
    where: whereClause,
    skip,
    take,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      phone: true,
      jobTitle: true,
      organization: true,
      mustChangePassword: true,
      lastLoginAt: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: {
          assignedLeads: true,
          assignedCustomers: true,
          responsibleOrders: true,
          assignedSaleTasks: {
            where: { isCompleted: false },
          },
        },
      },
    },
  });

  return {
    employees: users,
    totalCount,
    activeCount,
    inactiveCount,
    recentlyAddedCount,
    filteredCount,
    totalPages: Math.ceil(filteredCount / take) || 1,
    currentPage: page,
  };
}

export async function getEmployeePerformance(
  employeeId: string,
  userContext?: AuthenticatedUser
) {
  await (userContext ? Promise.resolve() : requireAdmin());

  const employee = await prisma.user.findUnique({
    where: { id: employeeId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      phone: true,
      jobTitle: true,
      organization: true,
      mustChangePassword: true,
      lastLoginAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!employee) return null;

  // 1. Leads assigned count and recent items
  const [leadsAssignedCount, assignedLeads] = await Promise.all([
    prisma.lead.count({ where: { assignedToId: employeeId } }),
    prisma.lead.findMany({
      where: { assignedToId: employeeId },
      select: {
        id: true,
        companyName: true,
        contactPerson: true,
        status: true,
        createdAt: true,
      },
      take: 5,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  // 2. Customers assigned count and recent items
  const [customersAssignedCount, assignedCustomers] = await Promise.all([
    prisma.customer.count({ where: { assignedToId: employeeId } }),
    prisma.customer.findMany({
      where: { assignedToId: employeeId },
      select: {
        id: true,
        companyName: true,
        contactPerson: true,
        industry: true,
        createdAt: true,
      },
      take: 5,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  // 3. Leads processed
  const leadsProcessedCount = await prisma.lead.count({
    where: {
      OR: [
        { assignedToId: employeeId, status: { not: SalesStatus.NEW_LEAD } },
        { activities: { some: { userId: employeeId } } },
      ],
    },
  });

  // 4. Customers contacted
  const [customerActivities, saleComms] = await Promise.all([
    prisma.customerActivity.findMany({
      where: { userId: employeeId },
      select: { customerId: true },
      distinct: ["customerId"],
    }),
    prisma.saleCommunication.findMany({
      where: { userId: employeeId, sale: { customerId: { not: null } } },
      select: { sale: { select: { customerId: true } } },
    }),
  ]);

  const uniqueCustomerIds = new Set<string>();
  customerActivities.forEach((ca) => uniqueCustomerIds.add(ca.customerId));
  saleComms.forEach((sc) => {
    if (sc.sale?.customerId) uniqueCustomerIds.add(sc.sale.customerId);
  });
  const customersContactedCount = uniqueCustomerIds.size;

  // 5. Conversations documented
  const [commsCount, leadActsCount, custActsCount] = await Promise.all([
    prisma.saleCommunication.count({ where: { userId: employeeId } }),
    prisma.leadActivity.count({ where: { userId: employeeId } }),
    prisma.customerActivity.count({ where: { userId: employeeId } }),
  ]);
  const conversationsDocumentedCount = commsCount + leadActsCount + custActsCount;

  // 6. Quotations created / assigned
  const [quotationsCreatedCount, assignedQuotations] = await Promise.all([
    prisma.quotation.count({
      where: {
        OR: [{ createdById: employeeId }, { responsibleEmployeeId: employeeId }],
      },
    }),
    prisma.quotation.findMany({
      where: {
        OR: [{ createdById: employeeId }, { responsibleEmployeeId: employeeId }],
      },
      select: {
        id: true,
        quotationNumber: true,
        quotationPrice: true,
        status: true,
        createdAt: true,
        customer: { select: { companyName: true } },
      },
      take: 5,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  // 7. Orders won & Revenue generated
  const wonOrders = await prisma.order.findMany({
    where: {
      OR: [{ responsibleEmployeeId: employeeId }, { createdById: employeeId }],
      status: { in: ["CONFIRMED", "COMPLETED", "IN_PRODUCTION"] },
    },
    select: {
      id: true,
      orderNumber: true,
      totalAmount: true,
      serviceSold: true,
      orderDate: true,
      status: true,
      customer: {
        select: { id: true, companyName: true },
      },
    },
    orderBy: { orderDate: "desc" },
  });

  const ordersWonCount = wonOrders.length;
  const revenueGenerated =
    Math.round(
      wonOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0) * 100
    ) / 100;

  // 8. Projects assigned
  const [projectsCount, assignedProjects] = await Promise.all([
    prisma.project.count({
      where: {
        OR: [{ assignedToId: employeeId }, { createdById: employeeId }],
      },
    }),
    prisma.project.findMany({
      where: {
        OR: [{ assignedToId: employeeId }, { createdById: employeeId }],
      },
      select: {
        id: true,
        projectNumber: true,
        title: true,
        status: true,
        targetHandoverDate: true,
        customer: { select: { companyName: true } },
      },
      take: 5,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  // 9. Outstanding tasks
  const outstandingTasks = await prisma.saleTask.findMany({
    where: {
      assignedToId: employeeId,
      isCompleted: false,
    },
    include: {
      sale: {
        select: {
          id: true,
          title: true,
          customer: { select: { companyName: true } },
          lead: { select: { companyName: true } },
        },
      },
    },
    orderBy: { dueDate: "asc" },
  });

  // 10. Recent activity log for this employee
  const recentAuditLogs = await prisma.auditLog.findMany({
    where: { userId: employeeId },
    take: 10,
    orderBy: { createdAt: "desc" },
  });

  return {
    employee,
    metrics: {
      leadsAssigned: leadsAssignedCount,
      customersAssigned: customersAssignedCount,
      leadsProcessed: leadsProcessedCount,
      customersContacted: customersContactedCount,
      conversationsDocumented: conversationsDocumentedCount,
      quotationsCreated: quotationsCreatedCount,
      ordersWon: ordersWonCount,
      revenueGenerated,
      projectsCount,
      outstandingTasksCount: outstandingTasks.length,
    },
    assignedLeads,
    assignedCustomers,
    assignedQuotations,
    assignedProjects,
    wonOrders: wonOrders.slice(0, 5),
    outstandingTasks,
    recentAuditLogs,
  };
}

export async function createEmployee(data: EmployeeCreateFormValues) {
  const admin = await requireAdmin();
  const validated = employeeCreateSchema.parse(data);

  // Check unique email
  const existing = await prisma.user.findUnique({
    where: { email: validated.email },
  });

  if (existing) {
    throw new Error(`An account with email ${validated.email} already exists.`);
  }

  const saltRounds = 12;
  const passwordHash = await bcrypt.hash(validated.password, saltRounds);

  const newUser = await prisma.user.create({
    data: {
      name: validated.name,
      email: validated.email,
      phone: validated.phone || null,
      jobTitle: validated.jobTitle || null,
      passwordHash,
      role: validated.role,
      isActive: validated.isActive,
      mustChangePassword: true,
      organization: "EmanCopys",
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      phone: true,
      jobTitle: true,
      organization: true,
      mustChangePassword: true,
      createdAt: true,
    },
  });

  await logAudit({
    userId: admin.id,
    action: AuditAction.CREATE,
    entityType: "EMPLOYEE",
    entityId: newUser.id,
    entityName: newUser.name,
    details: `Created new ${newUser.role.toLowerCase()} account for ${newUser.name} (${newUser.email}). Set mustChangePassword flag.`,
    metadata: {
      role: newUser.role,
      email: newUser.email,
      organization: "EmanCopys",
      jobTitle: newUser.jobTitle,
    },
  });

  safeRevalidate("/employees");
  safeRevalidate("/dashboard");

  return {
    success: true,
    employeeId: newUser.id,
    employee: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
    },
  };
}

export async function updateEmployee(id: string, data: EmployeeUpdateFormValues) {
  const admin = await requireAdmin();
  const validated = employeeUpdateSchema.parse(data);

  const existing = await prisma.user.findUnique({
    where: { id },
  });

  if (!existing) {
    throw new Error("Employee account not found.");
  }

  // Prevent admin from deactivating or demoting themselves
  if (existing.id === admin.id) {
    if (!validated.isActive) {
      throw new Error("You cannot deactivate your own administrator account.");
    }
    if (validated.role !== Role.ADMIN) {
      throw new Error("You cannot remove administrator privileges from your own account.");
    }
  }

  // Check email uniqueness if email changed
  if (validated.email !== existing.email) {
    const emailInUse = await prisma.user.findUnique({
      where: { email: validated.email },
    });
    if (emailInUse && emailInUse.id !== id) {
      throw new Error(`Email address ${validated.email} is already in use by another user.`);
    }
  }

  let newPasswordHash: string | undefined = undefined;
  if (validated.password && validated.password.trim().length >= 8) {
    newPasswordHash = await bcrypt.hash(validated.password.trim(), 12);
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      name: validated.name,
      email: validated.email,
      phone: validated.phone || null,
      jobTitle: validated.jobTitle || null,
      role: validated.role,
      isActive: validated.isActive,
      ...(newPasswordHash
        ? { passwordHash: newPasswordHash, mustChangePassword: true }
        : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      phone: true,
      jobTitle: true,
      mustChangePassword: true,
    },
  });

  const changes: string[] = [];
  if (existing.role !== updated.role) {
    changes.push(`Role changed from ${existing.role} to ${updated.role}`);
  }
  if (existing.isActive !== updated.isActive) {
    changes.push(`Account ${updated.isActive ? "activated" : "deactivated"}`);
  }
  if (newPasswordHash) {
    changes.push("Password reset (mustChangePassword set to true)");
  }

  await logAudit({
    userId: admin.id,
    action: AuditAction.UPDATE,
    entityType: "EMPLOYEE",
    entityId: id,
    entityName: updated.name,
    details: `Updated employee profile for ${updated.name}. ${changes.join(", ")}.`,
  });

  safeRevalidate(`/employees/${id}`);
  safeRevalidate("/employees");
  safeRevalidate("/dashboard");

  return { success: true, employee: updated };
}

export async function toggleEmployeeStatus(id: string, isActive: boolean) {
  const admin = await requireAdmin();

  if (id === admin.id) {
    throw new Error("You cannot change the active status of your own administrator account.");
  }

  const existing = await prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, isActive: true },
  });

  if (!existing) {
    throw new Error("Employee account not found.");
  }

  const updated = await prisma.user.update({
    where: { id },
    data: { isActive },
    select: { id: true, name: true, email: true, isActive: true },
  });

  await logAudit({
    userId: admin.id,
    action: isActive ? AuditAction.ACTIVATED : AuditAction.DEACTIVATED,
    entityType: "EMPLOYEE",
    entityId: id,
    entityName: updated.name,
    details: `${isActive ? "Activated" : "Deactivated"} employee account for ${updated.name} (${updated.email}). Historical records preserved.`,
  });

  safeRevalidate(`/employees/${id}`);
  safeRevalidate("/employees");
  safeRevalidate("/dashboard");

  return { success: true, isActive: updated.isActive };
}

export async function resetEmployeePassword(data: ResetPasswordFormValues) {
  const admin = await requireAdmin();
  const validated = resetPasswordSchema.parse(data);

  const existing = await prisma.user.findUnique({
    where: { id: validated.employeeId },
    select: { id: true, name: true, email: true, role: true },
  });

  if (!existing) {
    throw new Error("Employee account not found.");
  }

  const passwordHash = await bcrypt.hash(validated.temporaryPassword, 12);

  await prisma.user.update({
    where: { id: validated.employeeId },
    data: {
      passwordHash,
      mustChangePassword: true,
    },
  });

  await logAudit({
    userId: admin.id,
    action: AuditAction.PASSWORD_RESET,
    entityType: "EMPLOYEE",
    entityId: existing.id,
    entityName: existing.name,
    details: `Administrator initiated password reset for ${existing.name} (${existing.email}). Mandatory password change on next login enabled.`,
  });

  safeRevalidate(`/employees/${existing.id}`);
  safeRevalidate("/employees");

  return { success: true, employeeName: existing.name, email: existing.email };
}

export async function changeInitialPassword(
  data: MandatoryChangePasswordFormValues
) {
  const user = await requireAuth();
  const validated = mandatoryChangePasswordSchema.parse(data);

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
  });

  if (!dbUser || !dbUser.isActive) {
    throw new Error("User account is inactive or not found.");
  }

  // Verify temporary password
  const matchesCurrent = await bcrypt.compare(
    validated.currentPassword,
    dbUser.passwordHash
  );

  if (!matchesCurrent) {
    throw new Error("The current temporary password you entered is incorrect.");
  }

  // Hash new password
  const newPasswordHash = await bcrypt.hash(validated.newPassword, 12);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: newPasswordHash,
      mustChangePassword: false,
    },
  });

  await logAudit({
    userId: user.id,
    action: AuditAction.UPDATE,
    entityType: "EMPLOYEE",
    entityId: user.id,
    entityName: dbUser.name,
    details: `Employee ${dbUser.name} (${dbUser.email}) successfully changed their mandatory initial password.`,
  });

  safeRevalidate("/dashboard");
  safeRevalidate("/change-password");

  return { success: true };
}
