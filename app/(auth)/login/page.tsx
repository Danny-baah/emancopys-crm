"use client";

import { useState, Suspense } from "react";
import Image from "next/image";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Users,
  TrendingUp,
  Layers,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  AlertCircle,
  Check,
} from "lucide-react";
import { toast } from "sonner";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      setErrorMessage("Please enter both your email address and password.");
      return;
    }

    setIsLoading(true);

    try {
      const result = await signIn("credentials", {
        email: trimmedEmail,
        password,
        redirect: false,
        callbackUrl,
      });

      if (!result) {
        setErrorMessage("An unexpected authentication error occurred.");
        return;
      }

      if (result.error) {
        if (result.error.includes("ACCOUNT_DEACTIVATED")) {
          setErrorMessage("This account has been deactivated. Please contact an administrator.");
        } else {
          setErrorMessage("Invalid email or password. Please verify your credentials.");
        }
        return;
      }

      toast.success("Signed in successfully");
      router.push(callbackUrl);
      router.refresh();
    } catch {
      setErrorMessage("Unable to connect to authentication service. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="w-full max-w-[450px]">
      <div className="rounded-[28px] bg-white p-8 sm:p-11 shadow-[0_20px_50px_rgba(0,0,0,0.06)] border border-[#e7e1d5]">
        {/* Mobile-only brand logo header */}
        <div className="lg:hidden flex items-center gap-3 mb-6">
          <Image
            src="/logo.png"
            alt="EmanCopys"
            width={120}
            height={30}
            style={{ width: "auto", height: "auto" }}
            className="h-7 w-auto object-contain"
          />
          <span className="text-[10px] font-semibold tracking-[0.2em] text-[#1f4847] uppercase border-l border-[#e7e1d5] pl-2.5">
            CRM
          </span>
        </div>

        {/* Card Header */}
        <div className="mb-7">
          <h2 className="font-serif text-[32px] sm:text-[36px] font-normal text-[#0f0e0c] tracking-tight leading-none">
            Welcome Back
          </h2>
          <div className="w-10 h-0.5 bg-[#1f4847] rounded-full mt-3" />
          <p className="mt-3 text-sm text-[#5f6964]">
            Sign in to access your EmanCopys CRM workspace.
          </p>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
            <p className="flex-1 font-medium leading-relaxed">{errorMessage}</p>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Email field */}
          <div className="space-y-1.5">
            <label
              htmlFor="email"
              className="block text-xs font-semibold text-[#0f0e0c]"
            >
              Corporate Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8a9992] pointer-events-none" />
              <input
                id="email"
                type="email"
                placeholder="name@emancopys.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
                autoComplete="email"
                className="w-full h-12 pl-10 pr-4 rounded-xl border border-[#dcd5c7] bg-white text-sm text-[#0f0e0c] placeholder:text-[#9fa9a4] focus:outline-none focus:border-[#1f4847] focus:ring-1 focus:ring-[#1f4847] transition-all disabled:opacity-50"
              />
            </div>
          </div>

          {/* Password field */}
          <div className="space-y-1.5">
            <label
              htmlFor="password"
              className="block text-xs font-semibold text-[#0f0e0c]"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8a9992] pointer-events-none" />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isLoading}
                autoComplete="current-password"
                className="w-full h-12 pl-10 pr-11 rounded-xl border border-[#dcd5c7] bg-white text-sm text-[#0f0e0c] placeholder:text-[#9fa9a4] focus:outline-none focus:border-[#1f4847] focus:ring-1 focus:ring-[#1f4847] transition-all disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8a9992] hover:text-[#0f0e0c] transition-colors p-1 cursor-pointer"
                aria-label={showPassword ? "Hide password" : "Show password"}
                tabIndex={-1}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {/* Remember me & Forgot password */}
          <div className="flex items-center justify-between pt-0.5">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <button
                type="button"
                role="checkbox"
                aria-checked={rememberMe}
                onClick={() => setRememberMe(!rememberMe)}
                className={`h-4 w-4 rounded-[5px] flex items-center justify-center transition-colors cursor-pointer ${
                  rememberMe
                    ? "bg-[#1f4847] text-white"
                    : "border border-[#dcd5c7] bg-white"
                }`}
              >
                {rememberMe && <Check className="h-3 w-3 stroke-[3]" />}
              </button>
              <span className="text-xs text-[#0f0e0c] font-normal">
                Remember me
              </span>
            </label>

            <button
              type="button"
              onClick={() =>
                toast.info("Please contact your CRM administrator to reset your credentials.")
              }
              className="text-xs font-semibold text-[#1f4847] hover:underline cursor-pointer"
            >
              Forgot password?
            </button>
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-12 rounded-xl bg-[#0f0e0c] hover:bg-[#1f4847] active:bg-[#0f1413] text-[#f5f1e8] text-sm font-medium flex items-center justify-center gap-2 transition-all shadow-sm disabled:opacity-60 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-white/80" />
                <span>Authenticating...</span>
              </>
            ) : (
              <>
                <span>Sign In to Workspace</span>
                <ArrowRight className="h-4 w-4 stroke-[2.2]" />
              </>
            )}
          </button>
        </form>

        {/* Footer separator */}
        <div className="relative mt-9 pt-3 flex items-center justify-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#e7e1d5]" />
          </div>
          <div className="relative bg-white px-3.5 text-xs text-[#71807b] font-normal">
            EmanCopys CRM
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[#f5f1e8]">
      {/* LEFT BRAND PANEL (Obsidian & Agency Teal, desktop only) */}
      <section className="hidden lg:flex relative w-full lg:w-[47%] bg-[#0f1413] text-white flex-col justify-between overflow-hidden p-8 sm:p-12 lg:p-16 shrink-0 border-r border-[#1a2321]">
        {/* Ambient teal glow in corners */}
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#1f4847]/25 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-[#1f4847]/15 blur-3xl pointer-events-none" />

        {/* Content Container (Layered above background graphics) */}
        <div className="relative z-10 flex flex-col justify-between h-full">
          {/* Top Logo & Branding */}
          <div>
            <div className="flex items-center gap-3">
              <Image
                src="/logo.png"
                alt="EmanCopys"
                width={130}
                height={32}
                style={{ width: "auto", height: "auto" }}
                className="h-8 w-auto brightness-0 invert object-contain"
                priority
              />
              <span className="text-[10px] font-semibold tracking-[0.25em] text-[#4a8b87] uppercase border-l border-white/15 pl-2.5">
                CRM
              </span>
            </div>

            {/* Tagline */}
            <p className="mt-14 mb-4 text-[11px] font-semibold tracking-[0.22em] text-[#6b7c77] uppercase">
              Client &amp; Operations Management
            </p>

            {/* Main Hero Headline */}
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] leading-[1.18] font-normal text-white max-w-md">
              Manage Clients,
              <br />
              Projects and Operations
              <br />
              in One Workspace
            </h2>

            {/* Sub-description */}
            <p className="mt-4 text-sm sm:text-[15px] text-[#9ca3af] leading-relaxed max-w-[390px]">
              A centralized CRM for client relationships, sales pipelines, projects and team
              collaboration.
            </p>
          </div>

          {/* Three Feature Cards */}
          <div className="mt-12 lg:mt-16 space-y-4 max-w-md">
            {/* Feature 1 */}
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5 text-[#4a8b87]" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white leading-tight">
                  Client Management
                </h3>
                <p className="text-xs text-[#9ca3af] mt-0.5">
                  Keep all client information and history in one place
                </p>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                <TrendingUp className="w-5 h-5 text-[#4a8b87]" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white leading-tight">
                  Track Engagements
                </h3>
                <p className="text-xs text-[#9ca3af] mt-0.5">
                  Quotations, orders, tasks and status updates
                </p>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                <Layers className="w-5 h-5 text-[#4a8b87]" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white leading-tight">
                  Drive Growth
                </h3>
                <p className="text-xs text-[#9ca3af] mt-0.5">
                  Turn client engagements into lasting relationships
                </p>
              </div>
            </div>
          </div>

          {/* Footer Copyright */}
          <div className="pt-8 border-t border-white/5 mt-8">
            <div className="text-xs text-[#6b7c77]">
              &copy; {new Date().getFullYear()} EmanCopys. All rights reserved.
            </div>
          </div>
        </div>
      </section>

      {/* RIGHT CANVAS PANEL (Warm cream canvas) */}
      <section className="relative flex-1 bg-[#f5f1e8] flex items-center justify-center p-4 sm:p-10 lg:p-16 overflow-hidden min-h-screen lg:min-h-[600px]">
        {/* Floating White Card */}
        <div className="relative z-10 w-full flex justify-center">
          <Suspense
            fallback={
              <div className="w-full max-w-[450px] rounded-[28px] bg-white p-10 shadow-lg text-center text-sm text-[#71807b]">
                <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-[#1f4847]" />
                Loading workspace...
              </div>
            }
          >
            <LoginForm />
          </Suspense>
        </div>
      </section>
    </div>
  );
}