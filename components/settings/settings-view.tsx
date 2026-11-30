"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Globe,
  Building2,
  ShieldCheck,
  Lock,
  Eye,
  EyeOff,
  Save,
  Check,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Role } from "@/lib/generated/prisma/enums";
import { useLanguage } from "@/lib/i18n/language-context";
import { Language } from "@/lib/i18n/translations";
import {
  updateProfile,
  updatePassword,
  updateCompanyDetails,
} from "@/actions/settings";

interface SettingsViewProps {
  initialUser: {
    id: string;
    name: string;
    email: string;
    role: Role;
    phone?: string | null;
    jobTitle?: string | null;
    organization?: string | null;
    lastLoginAt?: Date | string | null;
    createdAt?: Date | string | null;
  };
}

type TabType = "profile" | "language" | "company" | "security";

export function SettingsView({ initialUser }: SettingsViewProps) {
  const router = useRouter();
  const { language, setLanguage, t, isGerman } = useLanguage();
  const [activeTab, setActiveTab] = useState<TabType>("profile");

  // Profile Form State
  const [profileName, setProfileName] = useState(initialUser.name || "");
  const [profilePhone, setProfilePhone] = useState(initialUser.phone || "");
  const [profileJobTitle, setProfileJobTitle] = useState(initialUser.jobTitle || "");
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Company Form State
  const [orgName, setOrgName] = useState(initialUser.organization || "EmanCopys");
  const [isSavingCompany, setIsSavingCompany] = useState(false);

  // Security Form State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  // Format Dates nicely
  function formatDate(d?: Date | string | null) {
    if (!d) return t.settings.profile.never;
    const date = new Date(d);
    if (isNaN(date.getTime())) return t.settings.profile.never;
    return new Intl.DateTimeFormat(isGerman ? "de-DE" : "en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);
  }

  // Handle Profile Update
  async function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!profileName.trim()) {
      toast.error(isGerman ? "Name darf nicht leer sein" : "Name cannot be empty");
      return;
    }

    setIsSavingProfile(true);
    try {
      const res = await updateProfile({
        name: profileName,
        phone: profilePhone,
        jobTitle: profileJobTitle,
      });

      if (res.success) {
        toast.success(t.settings.profile.successMessage);
        router.refresh();
      } else {
        toast.error(res.error || t.settings.profile.errorMessage);
      }
    } catch {
      toast.error(t.settings.profile.errorMessage);
    } finally {
      setIsSavingProfile(false);
    }
  }

  // Handle Company Update
  async function handleCompanySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (initialUser.role !== Role.ADMIN) return;

    setIsSavingCompany(true);
    try {
      const res = await updateCompanyDetails({
        organizationName: orgName,
      });

      if (res.success) {
        toast.success(t.settings.company.successMessage);
        router.refresh();
      } else {
        toast.error(res.error || (isGerman ? "Fehler beim Speichern" : "Failed to save"));
      }
    } catch {
      toast.error(isGerman ? "Fehler beim Speichern" : "Failed to save");
    } finally {
      setIsSavingCompany(false);
    }
  }

  // Handle Password Update
  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!currentPassword) {
      toast.error(isGerman ? "Bitte aktuelles Passwort eingeben." : "Please enter your current password.");
      return;
    }

    if (newPassword.length < 8) {
      toast.error(t.settings.security.errorTooShort);
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error(t.settings.security.errorMismatch);
      return;
    }

    setIsSavingPassword(true);
    try {
      const res = await updatePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });

      if (res.success) {
        toast.success(t.settings.security.successMessage);
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        if (res.error === "incorrect_current_password") {
          toast.error(t.settings.security.errorIncorrectCurrent);
        } else if (res.error === "passwords_mismatch") {
          toast.error(t.settings.security.errorMismatch);
        } else if (res.error === "password_too_short") {
          toast.error(t.settings.security.errorTooShort);
        } else {
          toast.error(isGerman ? "Fehler beim Ändern des Passworts." : "Failed to update password.");
        }
      }
    } catch {
      toast.error(isGerman ? "Ein unerwarteter Fehler ist aufgetreten." : "An unexpected error occurred.");
    } finally {
      setIsSavingPassword(false);
    }
  }

  const tabs: { id: TabType; label: string; icon: React.ElementType }[] = [
    { id: "profile", label: t.settings.tabs.profile, icon: User },
    { id: "language", label: t.settings.tabs.language, icon: Globe },
    { id: "company", label: t.settings.tabs.company, icon: Building2 },
    { id: "security", label: t.settings.tabs.security, icon: ShieldCheck },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* Top Banner Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-3xl bg-[#0f1413] text-white shadow-xl relative overflow-hidden">
        {/* Glow decoration */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-br from-[#1f4847]/40 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/10 text-white/80 text-[11px] font-medium tracking-wide uppercase">
            <Sparkles className="w-3 h-3 text-[#7ec4bf]" />
            <span>EmanCopys CRM</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-medium text-white tracking-tight">
            {t.settings.title}
          </h1>
          <p className="text-xs sm:text-sm text-[#9ca3af] max-w-xl">
            {t.settings.subtitle}
          </p>
        </div>

        {/* Quick Language Toggle Pill */}
        <div className="relative z-10 flex items-center bg-[#1a2321] p-1 rounded-2xl border border-white/10 shrink-0 self-start sm:self-center">
          <button
            type="button"
            onClick={() => setLanguage("de")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              language === "de"
                ? "bg-[#1f4847] text-white shadow-sm"
                : "text-[#9ca3af] hover:text-white"
            }`}
          >
            <span>🇩🇪</span>
            <span>Deutsch</span>
          </button>
          <button
            type="button"
            onClick={() => setLanguage("en")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              language === "en"
                ? "bg-[#1f4847] text-white shadow-sm"
                : "text-[#9ca3af] hover:text-white"
            }`}
          >
            <span>🇬🇧</span>
            <span>English</span>
          </button>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold transition-all shrink-0 cursor-pointer ${
                isActive
                  ? "bg-[#1f4847] text-white shadow-sm"
                  : "bg-white text-[#556660] hover:text-[#0f0e0c] hover:bg-[#eae4d5]/50 border border-[#e5dfd3]"
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? "text-[#7ec4bf]" : "text-[#8a9992]"}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT 1: PROFIL */}
      {activeTab === "profile" && (
        <div className="bg-white rounded-3xl border border-[#e5dfd3] shadow-sm overflow-hidden">
          <div className="p-6 sm:p-8 border-b border-[#f0ebe0]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#f0f7f5] text-[#1f4847] flex items-center justify-center font-bold shrink-0">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-serif font-semibold text-[#0f0e0c]">
                  {t.settings.profile.title}
                </h2>
                <p className="text-xs text-[#71807b]">
                  {t.settings.profile.description}
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleProfileSubmit} className="p-6 sm:p-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Full Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#293b34]">
                  {t.settings.profile.fullName} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#d8d2c4] bg-[#faf8f5] text-xs sm:text-sm text-[#0f0e0c] focus:outline-none focus:border-[#1f4847] focus:ring-1 focus:ring-[#1f4847] transition-all"
                />
              </div>

              {/* Email (Read-Only) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#293b34]">
                    {t.settings.profile.email}
                  </label>
                  <span className="text-[10px] text-[#8a9992] bg-[#f0f3f1] px-2 py-0.5 rounded-full">
                    {isGerman ? "Verifiziert" : "Verified"}
                  </span>
                </div>
                <input
                  type="email"
                  disabled
                  value={initialUser.email}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] bg-[#f0ede6]/60 text-xs sm:text-sm text-[#66706b] cursor-not-allowed"
                />
                <p className="text-[10px] text-[#8a9992] leading-tight">
                  {t.settings.profile.emailReadOnlyNotice}
                </p>
              </div>

              {/* Phone */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#293b34]">
                  {t.settings.profile.phone}
                </label>
                <input
                  type="tel"
                  value={profilePhone}
                  placeholder={t.settings.profile.phonePlaceholder}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#d8d2c4] bg-[#faf8f5] text-xs sm:text-sm text-[#0f0e0c] focus:outline-none focus:border-[#1f4847] focus:ring-1 focus:ring-[#1f4847] transition-all"
                />
              </div>

              {/* Job Title */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#293b34]">
                  {t.settings.profile.jobTitle}
                </label>
                <input
                  type="text"
                  value={profileJobTitle}
                  placeholder={t.settings.profile.jobTitlePlaceholder}
                  onChange={(e) => setProfileJobTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#d8d2c4] bg-[#faf8f5] text-xs sm:text-sm text-[#0f0e0c] focus:outline-none focus:border-[#1f4847] focus:ring-1 focus:ring-[#1f4847] transition-all"
                />
              </div>
            </div>

            {/* Metadata Pills */}
            <div className="p-4 rounded-2xl bg-[#faf8f5] border border-[#eee8db] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#71807b]">{t.settings.profile.role}:</span>
                <span className="font-semibold px-2.5 py-0.5 rounded-full text-[11px] bg-[#1f4847] text-white">
                  {initialUser.role === Role.ADMIN ? t.topNav.adminRole : t.topNav.employeeRole}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#71807b]">{t.settings.profile.lastLogin}:</span>
                <span className="font-medium text-[#293b34]">
                  {formatDate(initialUser.lastLoginAt)}
                </span>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={isSavingProfile}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#1f4847] hover:bg-[#183938] text-white text-xs sm:text-sm font-semibold transition-all shadow-sm cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>
                  {isSavingProfile
                    ? t.settings.profile.savingButton
                    : t.settings.profile.saveButton}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB CONTENT 2: SPRACHE & REGION */}
      {activeTab === "language" && (
        <div className="bg-white rounded-3xl border border-[#e5dfd3] shadow-sm overflow-hidden space-y-6">
          <div className="p-6 sm:p-8 border-b border-[#f0ebe0]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#f0f7f5] text-[#1f4847] flex items-center justify-center font-bold shrink-0">
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-serif font-semibold text-[#0f0e0c]">
                  {t.settings.languageTab.title}
                </h2>
                <p className="text-xs text-[#71807b]">
                  {t.settings.languageTab.description}
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {/* Language Selector Cards */}
            <div className="space-y-3">
              <label className="text-xs font-semibold text-[#293b34] uppercase tracking-wider">
                {t.settings.languageTab.selectLanguage}
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* German Option Card */}
                <div
                  onClick={() => {
                    setLanguage("de");
                    toast.success(isGerman ? "Sprache auf Deutsch festgelegt" : "Language set to German");
                  }}
                  className={`p-5 rounded-2xl border-2 transition-all cursor-pointer relative ${
                    language === "de"
                      ? "border-[#1f4847] bg-[#f4f8f7] shadow-sm"
                      : "border-[#e5dfd3] bg-[#faf8f5] hover:border-[#1f4847]/40"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">🇩🇪</span>
                      <div>
                        <div className="font-semibold text-sm text-[#0f0e0c]">
                          {t.settings.languageTab.germanOption}
                        </div>
                        <div className="text-[11px] text-[#71807b] mt-0.5">
                          {t.settings.languageTab.germanSub}
                        </div>
                      </div>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                        language === "de"
                          ? "border-[#1f4847] bg-[#1f4847] text-white"
                          : "border-[#c4bdb0]"
                      }`}
                    >
                      {language === "de" && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                  </div>
                  {language === "de" && (
                    <div className="mt-3 pt-3 border-t border-[#1f4847]/10 flex items-center gap-1.5 text-[11px] text-[#1f4847] font-medium">
                      <Check className="w-3.5 h-3.5" />
                      <span>{isGerman ? "Aktuell aktivierte Sprache" : "Currently active language"}</span>
                    </div>
                  )}
                </div>

                {/* English Option Card */}
                <div
                  onClick={() => {
                    setLanguage("en");
                    toast.success(isGerman ? "Language set to English" : "Sprache auf Englisch festgelegt");
                  }}
                  className={`p-5 rounded-2xl border-2 transition-all cursor-pointer relative ${
                    language === "en"
                      ? "border-[#1f4847] bg-[#f4f8f7] shadow-sm"
                      : "border-[#e5dfd3] bg-[#faf8f5] hover:border-[#1f4847]/40"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">🇬🇧</span>
                      <div>
                        <div className="font-semibold text-sm text-[#0f0e0c]">
                          {t.settings.languageTab.englishOption}
                        </div>
                        <div className="text-[11px] text-[#71807b] mt-0.5">
                          {t.settings.languageTab.englishSub}
                        </div>
                      </div>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                        language === "en"
                          ? "border-[#1f4847] bg-[#1f4847] text-white"
                          : "border-[#c4bdb0]"
                      }`}
                    >
                      {language === "en" && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                  </div>
                  {language === "en" && (
                    <div className="mt-3 pt-3 border-t border-[#1f4847]/10 flex items-center gap-1.5 text-[11px] text-[#1f4847] font-medium">
                      <Check className="w-3.5 h-3.5" />
                      <span>Currently active language</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Regional Settings Preview for Germany */}
            <div className="p-5 rounded-2xl bg-[#faf8f5] border border-[#e5dfd3] space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#293b34] uppercase tracking-wider">
                  {t.settings.languageTab.regionalSettings}
                </span>
                <span className="text-[11px] font-semibold text-[#1f4847] bg-[#e6f0ed] px-2.5 py-0.5 rounded-full">
                  🇩🇪 Germany (DE)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-white border border-[#eee7db]">
                  <div className="text-[10px] text-[#71807b]">{t.settings.languageTab.currencyLabel}</div>
                  <div className="font-semibold text-[#0f0e0c] mt-0.5">{t.settings.languageTab.currencyValue}</div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-[#eee7db]">
                  <div className="text-[10px] text-[#71807b]">{t.settings.languageTab.localeLabel}</div>
                  <div className="font-semibold text-[#0f0e0c] mt-0.5">{t.settings.languageTab.localeValue}</div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-[#eee7db]">
                  <div className="text-[10px] text-[#71807b]">{t.settings.languageTab.timezoneLabel}</div>
                  <div className="font-semibold text-[#0f0e0c] mt-0.5">{t.settings.languageTab.timezoneValue}</div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-[#eee7db]">
                  <div className="text-[10px] text-[#71807b]">{t.settings.languageTab.dateFormatLabel}</div>
                  <div className="font-semibold text-[#0f0e0c] mt-0.5">{t.settings.languageTab.dateFormatValue}</div>
                </div>
              </div>

              <p className="text-[11px] text-[#71807b] leading-relaxed pt-1">
                ℹ️ {t.settings.languageTab.clientNotice}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 3: UNTERNEHMEN */}
      {activeTab === "company" && (
        <div className="bg-white rounded-3xl border border-[#e5dfd3] shadow-sm overflow-hidden">
          <div className="p-6 sm:p-8 border-b border-[#f0ebe0]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#f0f7f5] text-[#1f4847] flex items-center justify-center font-bold shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-serif font-semibold text-[#0f0e0c]">
                  {t.settings.company.title}
                </h2>
                <p className="text-xs text-[#71807b]">
                  {t.settings.company.description}
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleCompanySubmit} className="p-6 sm:p-8 space-y-6">
            {initialUser.role !== Role.ADMIN && (
              <div className="p-4 rounded-2xl bg-[#fff8eb] border border-[#f5e3bc] text-xs text-[#96601a] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{t.settings.company.adminOnlyNotice}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Company Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#293b34]">
                  {t.settings.company.nameLabel}
                </label>
                <input
                  type="text"
                  disabled={initialUser.role !== Role.ADMIN}
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#d8d2c4] bg-[#faf8f5] text-xs sm:text-sm text-[#0f0e0c] focus:outline-none focus:border-[#1f4847] focus:ring-1 focus:ring-[#1f4847] transition-all disabled:opacity-60"
                />
              </div>

              {/* Country / Location */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#293b34]">
                  {t.settings.company.countryLabel}
                </label>
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#d8d2c4] bg-[#f0ede6]/60 text-xs sm:text-sm text-[#0f0e0c]">
                  <span>🇩🇪</span>
                  <span className="font-semibold">{t.settings.company.countryValue}</span>
                </div>
              </div>

              {/* VAT / Steuernummer */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#293b34]">
                  {t.settings.company.vatIdLabel}
                </label>
                <input
                  type="text"
                  readOnly
                  value="DE 364 892 105"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] bg-[#f0ede6]/60 text-xs sm:text-sm text-[#66706b]"
                />
              </div>

              {/* Industry */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#293b34]">
                  {t.settings.company.industryLabel}
                </label>
                <input
                  type="text"
                  readOnly
                  value={t.settings.company.industryValue}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] bg-[#f0ede6]/60 text-xs sm:text-sm text-[#66706b]"
                />
              </div>
            </div>

            {initialUser.role === Role.ADMIN && (
              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingCompany}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#1f4847] hover:bg-[#183938] text-white text-xs sm:text-sm font-semibold transition-all shadow-sm cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>
                    {isSavingCompany
                      ? t.settings.company.savingButton
                      : t.settings.company.saveButton}
                  </span>
                </button>
              </div>
            )}
          </form>
        </div>
      )}

      {/* TAB CONTENT 4: SICHERHEIT */}
      {activeTab === "security" && (
        <div className="bg-white rounded-3xl border border-[#e5dfd3] shadow-sm overflow-hidden">
          <div className="p-6 sm:p-8 border-b border-[#f0ebe0]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#f0f7f5] text-[#1f4847] flex items-center justify-center font-bold shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-serif font-semibold text-[#0f0e0c]">
                  {t.settings.security.title}
                </h2>
                <p className="text-xs text-[#71807b]">
                  {t.settings.security.description}
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handlePasswordSubmit} className="p-6 sm:p-8 space-y-6 max-w-xl">
            {/* Current Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#293b34]">
                {t.settings.security.currentPassword} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showCurrentPass ? "text" : "password"}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#d8d2c4] bg-[#faf8f5] text-xs sm:text-sm text-[#0f0e0c] focus:outline-none focus:border-[#1f4847] focus:ring-1 focus:ring-[#1f4847] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPass(!showCurrentPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a9992] hover:text-[#0f0e0c] cursor-pointer"
                >
                  {showCurrentPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#293b34]">
                {t.settings.security.newPassword} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showNewPass ? "text" : "password"}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#d8d2c4] bg-[#faf8f5] text-xs sm:text-sm text-[#0f0e0c] focus:outline-none focus:border-[#1f4847] focus:ring-1 focus:ring-[#1f4847] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPass(!showNewPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a9992] hover:text-[#0f0e0c] cursor-pointer"
                >
                  {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirm New Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#293b34]">
                {t.settings.security.confirmPassword} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showConfirmPass ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#d8d2c4] bg-[#faf8f5] text-xs sm:text-sm text-[#0f0e0c] focus:outline-none focus:border-[#1f4847] focus:ring-1 focus:ring-[#1f4847] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPass(!showConfirmPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a9992] hover:text-[#0f0e0c] cursor-pointer"
                >
                  {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Password requirements hint */}
            <div className="p-4 rounded-2xl bg-[#faf8f5] border border-[#eee7db] text-xs text-[#71807b] space-y-1">
              <div className="font-semibold text-[#293b34]">
                {t.settings.security.requirementsTitle}
              </div>
              <div className="flex items-center gap-1.5 text-[11px]">
                <Check
                  className={`w-3.5 h-3.5 ${
                    newPassword.length >= 8 ? "text-green-600" : "text-[#8a9992]"
                  }`}
                />
                <span>{t.settings.security.reqLength}</span>
              </div>
            </div>

            <div className="pt-2 flex justify-start">
              <button
                type="submit"
                disabled={isSavingPassword}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#1f4847] hover:bg-[#183938] text-white text-xs sm:text-sm font-semibold transition-all shadow-sm cursor-pointer disabled:opacity-50"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {isSavingPassword
                    ? t.settings.security.changingButton
                    : t.settings.security.changeButton}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
