"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Role } from "@/lib/generated/prisma/enums";
import { createEmployee, updateEmployee } from "@/actions/employees";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Loader2,
  User,
  Lock,
  Mail,
  Phone,
  Briefcase,
  Sparkles,
  Eye,
  EyeOff,
  Building2,
} from "lucide-react";
import { generateSecurePassword } from "@/lib/utils/password-generator";
import { CredentialsConfirmationModal } from "@/components/employees/credentials-confirmation-modal";

interface EmployeeFormProps {
  initialData?: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
    jobTitle?: string | null;
    role: Role;
    isActive: boolean;
  };
  isSelf?: boolean;
}

export function EmployeeForm({ initialData, isSelf }: EmployeeFormProps) {
  const router = useRouter();
  const isEditing = !!initialData;
  const [loading, setLoading] = useState(false);

  // Form fields
  const [name, setName] = useState(initialData?.name || "");
  const [email, setEmail] = useState(initialData?.email || "");
  const [phone, setPhone] = useState(initialData?.phone || "");
  const [jobTitle, setJobTitle] = useState(initialData?.jobTitle || "");
  const [role, setRole] = useState<Role>(initialData?.role || Role.EMPLOYEE);
  const [isActive, setIsActive] = useState<boolean>(
    initialData ? initialData.isActive : true
  );

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // One-time credentials display modal state
  const [createdCredentials, setCreatedCredentials] = useState<{
    name: string;
    email: string;
    temporaryPassword: string;
    employeeId: string;
  } | null>(null);

  function handleGeneratePassword() {
    const generated = generateSecurePassword(14);
    setPassword(generated);
    setConfirmPassword(generated);
    setShowPassword(true);
    toast.success("Generated strong temporary password!");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Please enter the employee's name.");
      return;
    }

    if (!email.trim() || !email.includes("@")) {
      toast.error("Please enter a valid email address.");
      return;
    }

    if (!isEditing) {
      if (!password || password.length < 8) {
        toast.error("Temporary password must be at least 8 characters long.");
        return;
      }
      if (password !== confirmPassword) {
        toast.error("Passwords do not match.");
        return;
      }
    } else {
      if (password && password.length < 8) {
        toast.error("New password must be at least 8 characters long.");
        return;
      }
      if (password && password !== confirmPassword) {
        toast.error("Passwords do not match.");
        return;
      }
    }

    setLoading(true);
    try {
      if (isEditing && initialData) {
        await updateEmployee(initialData.id, {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim() || undefined,
          jobTitle: jobTitle.trim() || undefined,
          role,
          isActive,
          password: password.trim() || undefined,
        });
        toast.success(`Employee profile for ${name} updated successfully.`);
        router.push(`/employees/${initialData.id}`);
        router.refresh();
      } else {
        const res = await createEmployee({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim() || undefined,
          jobTitle: jobTitle.trim() || undefined,
          password: password.trim(),
          confirmPassword: confirmPassword.trim(),
          role,
          isActive,
        });

        // Trigger one-time credentials confirmation modal
        setCreatedCredentials({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          temporaryPassword: password.trim(),
          employeeId: res.employeeId,
        });
        toast.success(`Account for ${name} created successfully!`);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to save employee profile.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {/* One-Time Credentials Modal */}
      {createdCredentials && (
        <CredentialsConfirmationModal
          isOpen={true}
          onClose={() => {
            const empId = createdCredentials.employeeId;
            setCreatedCredentials(null);
            router.push(`/employees/${empId}`);
            router.refresh();
          }}
          employeeName={createdCredentials.name}
          email={createdCredentials.email}
          temporaryPassword={createdCredentials.temporaryPassword}
          isReset={false}
        />
      )}

      <div className="bg-white rounded-3xl p-7 lg:p-9 border border-[#e7e1d5] shadow-xs max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Personal Information */}
          <div>
            <div className="mb-4">
              <h2 className="text-sm font-semibold text-[#0f0e0c] uppercase tracking-wider">
                1. Personal Information
              </h2>
              <p className="text-xs text-[#5f6964] mt-0.5">
                Primary contact details and job role within EmanCopys.
              </p>
            </div>

            <div className="space-y-4">
              {/* Full Name */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-[#0f0e0c]">
                  Full Name *
                </Label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a9992] pointer-events-none" />
                  <Input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Sarah Jenkins"
                    className="pl-10 rounded-xl border-[#dcd5c7] text-sm focus:border-[#1f4847]"
                  />
                </div>
              </div>

              {/* Email Address */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-[#0f0e0c]">
                  Corporate Email Address *
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a9992] pointer-events-none" />
                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="sarah.jenkins@emancopys.com"
                    className="pl-10 rounded-xl border-[#dcd5c7] text-sm focus:border-[#1f4847]"
                  />
                </div>
                <p className="text-[11px] text-[#708078]">
                  Serves as the employee's username for logging in to the CRM.
                </p>
              </div>

              {/* Phone & Job Title */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-[#0f0e0c]">
                    Phone Number (Optional)
                  </Label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a9992] pointer-events-none" />
                    <Input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+233 24 123 4567"
                      className="pl-10 rounded-xl border-[#dcd5c7] text-sm focus:border-[#1f4847]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-[#0f0e0c]">
                    Job Title / Designation (Optional)
                  </Label>
                  <div className="relative">
                    <Briefcase className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a9992] pointer-events-none" />
                    <Input
                      type="text"
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      placeholder="e.g. Sales Specialist"
                      className="pl-10 rounded-xl border-[#dcd5c7] text-sm focus:border-[#1f4847]"
                    />
                  </div>
                </div>
              </div>

              {/* Organisation info badge */}
              <div className="p-3 rounded-2xl bg-[#faf6f0] border border-[#ebdccb] flex items-center gap-2.5 text-xs text-[#6b6052]">
                <Building2 className="w-4 h-4 text-[#1f4847] shrink-0" />
                <span>
                  Organization: <strong className="font-semibold text-[#0f0e0c]">EmanCopys</strong> (Digital Solutions Workspace)
                </span>
              </div>
            </div>
          </div>

          {/* Section 2: Account Permissions & Status */}
          <div className="pt-4 border-t border-[#f0f3f1]">
            <div className="mb-4">
              <h2 className="text-sm font-semibold text-[#0f0e0c] uppercase tracking-wider">
                2. Role & Access Status
              </h2>
              <p className="text-xs text-[#5f6964] mt-0.5">
                Control permissions and account availability.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-[#0f0e0c]">
                  Assigned Role *
                </Label>
                <Select
                  value={role}
                  onValueChange={(val) => setRole(val as Role)}
                  disabled={isSelf}
                >
                  <SelectTrigger className="rounded-xl border-[#dcd5c7] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl bg-white border-[#dcd5c7]">
                    <SelectItem value={Role.EMPLOYEE}>
                      Employee (Assigned Leads, Sales & Orders)
                    </SelectItem>
                    <SelectItem value={Role.ADMIN}>
                      Administrator (Full CRM Access & Settings)
                    </SelectItem>
                  </SelectContent>
                </Select>
                {isSelf && (
                  <p className="text-[10px] text-[#8a9992]">
                    You cannot modify your own administrator role.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-[#0f0e0c]">
                  Account Status *
                </Label>
                <Select
                  value={isActive ? "active" : "inactive"}
                  onValueChange={(val) => setIsActive(val === "active")}
                  disabled={isSelf}
                >
                  <SelectTrigger className="rounded-xl border-[#dcd5c7] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl bg-white border-[#dcd5c7]">
                    <SelectItem value="active">Active (Can sign in)</SelectItem>
                    <SelectItem value="inactive">
                      Deactivated (Access blocked)
                    </SelectItem>
                  </SelectContent>
                </Select>
                {isSelf && (
                  <p className="text-[10px] text-[#8a9992]">
                    You cannot deactivate your own account.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Section 3: Password / Credentials */}
          <div className="space-y-4 pt-4 border-t border-[#f0f3f1]">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-[#0f0e0c] uppercase tracking-wider">
                  3. {isEditing ? "Password Reset (Optional)" : "Temporary Password"}
                </h2>
                <p className="text-xs text-[#5f6964] mt-0.5">
                  {isEditing
                    ? "Leave blank to keep current password unchanged."
                    : "The employee will be forced to change this upon first login."}
                </p>
              </div>

              <button
                type="button"
                onClick={handleGeneratePassword}
                className="text-xs font-semibold text-[#1f4847] hover:underline flex items-center gap-1.5 cursor-pointer bg-[#f0f7f3] border border-[#d6ebd9] px-3 py-1.5 rounded-xl transition-all"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#1f4847]" />
                <span>Generate Strong Password</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Password */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-[#0f0e0c]">
                  {isEditing ? "New Password" : "Temporary Password *"}
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a9992] pointer-events-none" />
                  <Input
                    type={showPassword ? "text" : "password"}
                    required={!isEditing}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="pl-10 pr-10 rounded-xl border-[#dcd5c7] text-sm focus:border-[#1f4847]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8a9992] hover:text-[#0f0e0c]"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-[#0f0e0c]">
                  {isEditing ? "Confirm New Password" : "Confirm Temporary Password *"}
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a9992] pointer-events-none" />
                  <Input
                    type={showPassword ? "text" : "password"}
                    required={!isEditing || !!password}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="pl-10 rounded-xl border-[#dcd5c7] text-sm focus:border-[#1f4847]"
                  />
                </div>
              </div>
            </div>

            <p className="text-[11px] text-[#708078] leading-relaxed">
              Passwords are encrypted using bcrypt (12 salt rounds) before storage. Plaintext passwords are never stored or logged.
            </p>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-5 border-t border-[#f0f3f1]">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={loading}
              className="rounded-xl text-xs border-[#dcd5c7]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-[#0f0e0c] hover:bg-[#1f4847] text-[#f5f1e8] rounded-xl text-xs gap-1.5 font-medium px-5"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>
                {isEditing ? "Update Employee Profile" : "Create Employee Account"}
              </span>
            </Button>
          </div>
        </form>
      </div>
    </>
  );
}
