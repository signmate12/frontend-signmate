"use client";

import { Suspense, useEffect, useMemo, useState, type FormEvent } from "react";
import { sanitizeRedirectPath } from "@/lib/local-auth";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  AtSign,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthShell } from "@/components/auth-shell";
import { useAuth } from "@/app/auth-provider";
import { useLanguage } from "@/components/language-provider";

const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{1,28}[a-z0-9]$/;

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isReady, isAuthenticated, registerWithCredentials } = useAuth();
  const { language } = useLanguage();

  const redirectPath = sanitizeRedirectPath(searchParams.get("redirect"));
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isReady) return;
    if (isAuthenticated) {
      router.replace(redirectPath);
    }
  }, [isReady, isAuthenticated, router, redirectPath]);

  const passwordChecks = useMemo(() => {
    const hasLength = password.length >= 8;
    const hasLetter = /[A-Za-z]/.test(password);
    const hasNumber = /\d/.test(password);
    const score = Number(hasLength) + Number(hasLetter) + Number(hasNumber);
    return { hasLength, hasLetter, hasNumber, score };
  }, [password]);

  const usernameTrimmed = username.trim().replace(/^@/, "").toLowerCase();
  const isUsernameInvalid = usernameTrimmed.length > 0 && !USERNAME_RE.test(usernameTrimmed);
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;
  const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  const strengthLabel =
    passwordChecks.score <= 1
      ? language === "kh"
        ? "ខ្សោយ"
        : "Weak"
      : passwordChecks.score === 2
        ? language === "kh"
          ? "មធ្យម"
          : "Fair"
        : language === "kh"
          ? "រឹងមាំ"
          : "Strong";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError(language === "kh" ? "សូមបញ្ចូលអ៊ីមែលរបស់អ្នក។" : "Please enter your email address.");
      return;
    }
    if (isUsernameInvalid) {
      setError(
        language === "kh"
          ? "ឈ្មោះអ្នកប្រើប្រាស់ត្រូវមាន ៣ ដល់ ៣០ តួអក្សរ (អក្សរឡាតាំង លេខ . _ -)"
          : "Username must be 3–30 characters using letters, numbers, periods, underscores, or hyphens."
      );
      return;
    }
    if (password.length < 8) {
      setError(
        language === "kh"
          ? "ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៨ តួអក្សរ។"
          : "Password must be at least 8 characters long."
      );
      return;
    }
    if (password !== confirmPassword) {
      setError(
        language === "kh"
          ? "ពាក្យសម្ងាត់បញ្ជាក់មិនត្រូវគ្នាទេ។"
          : "Passwords do not match."
      );
      return;
    }

    setSubmitting(true);
    try {
      await registerWithCredentials({
        email: email.trim(),
        password,
        displayName: displayName.trim() || undefined,
        username: usernameTrimmed || undefined,
        rememberMe,
      });
      router.replace(redirectPath);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : language === "kh"
            ? "ការចុះឈ្មោះមិនជោគជ័យ។ សូមព្យាយាមម្តងទៀត។"
            : "Registration failed. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      activeTab="register"
      redirectPath={redirectPath}
      title={language === "kh" ? "បង្កើតគណនី SignMate" : "Create your account"}
      subtitle={
        language === "kh"
          ? "ចូលរួមបកប្រែ និងរួមចំណែកពង្រីកភាសាសញ្ញាខ្មែរ"
          : "Start translating and contributing to Khmer Sign Language."
      }
    >
      {error && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 px-3.5 py-3 text-sm text-destructive"
        >
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="space-y-1.5">
          <label htmlFor="register-name" className="text-xs font-medium text-foreground">
            {language === "kh" ? "ឈ្មោះពេញ" : "Full Name"}
          </label>
          <div className="relative">
            <User className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              id="register-name"
              type="text"
              autoComplete="name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={language === "kh" ? "ឧ. សុខ ដារ៉ា" : "e.g. Dara Sok"}
              className="h-11 pl-9 rounded-xl border-border bg-background"
              disabled={submitting}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-email" className="text-xs font-medium text-foreground">
            {language === "kh" ? "អ៊ីមែល" : "Email Address"}
          </label>
          <div className="relative">
            <Mail className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              id="register-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-11 pl-9 rounded-xl border-border bg-background"
              disabled={submitting}
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-username" className="text-xs font-medium text-foreground">
            {language === "kh" ? "ឈ្មោះអ្នកប្រើប្រាស់ (ស្រេចចិត្ត)" : "Username (optional)"}
          </label>
          <div className="relative">
            <AtSign className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              id="register-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="dara_sok"
              className="h-11 pl-9 rounded-xl border-border bg-background"
              disabled={submitting}
            />
          </div>
          {isUsernameInvalid && (
            <p className="text-[11px] text-destructive">
              {language === "kh"
                ? "ប្រើ ៣–៣០ តួអក្សរ (a-z, 0-9, ., _, -)"
                : "Use 3–30 characters (a-z, 0-9, ., _, -)"}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-password" className="text-xs font-medium text-foreground">
            {language === "kh" ? "ពាក្យសម្ងាត់" : "Password"}
          </label>
          <div className="relative">
            <Lock className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              id="register-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="h-11 pl-9 pr-10 rounded-xl border-border bg-background"
              disabled={submitting}
              minLength={8}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {password.length > 0 && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-2">
                <div className="grid flex-1 grid-cols-3 gap-1">
                  {[1, 2, 3].map((step) => {
                    const active = passwordChecks.score >= step;
                    const color =
                      passwordChecks.score === 1
                        ? "bg-rose-500"
                        : passwordChecks.score === 2
                          ? "bg-amber-500"
                          : "bg-primary";
                    return (
                      <div
                        key={step}
                        className={`h-1.5 rounded-full transition-colors ${
                          active ? color : "bg-border"
                        }`}
                      />
                    );
                  })}
                </div>
                <span className="text-[11px] font-medium text-muted-foreground">{strengthLabel}</span>
              </div>

              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
                <span className={`inline-flex items-center gap-1 ${passwordChecks.hasLength ? "text-primary" : "text-muted-foreground"}`}>
                  <Check className="h-3 w-3" />
                  {language === "kh" ? "៨+ តួអក្សរ" : "8+ chars"}
                </span>
                <span className={`inline-flex items-center gap-1 ${passwordChecks.hasLetter ? "text-primary" : "text-muted-foreground"}`}>
                  <Check className="h-3 w-3" />
                  {language === "kh" ? "មានអក្សរ" : "Letter"}
                </span>
                <span className={`inline-flex items-center gap-1 ${passwordChecks.hasNumber ? "text-primary" : "text-muted-foreground"}`}>
                  <Check className="h-3 w-3" />
                  {language === "kh" ? "មានលេខ" : "Number"}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-confirm-password" className="text-xs font-medium text-foreground">
            {language === "kh" ? "បញ្ជាក់ពាក្យសម្ងាត់" : "Confirm Password"}
          </label>
          <div className="relative">
            <Lock className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              id="register-confirm-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="h-11 pl-9 rounded-xl border-border bg-background"
              disabled={submitting}
              minLength={8}
              required
            />
          </div>
          {passwordsMatch && (
            <p className="inline-flex items-center gap-1 text-[11px] text-primary">
              <Check className="h-3 w-3" />
              {language === "kh" ? "ពាក្យសម្ងាត់ត្រូវគ្នា" : "Passwords match"}
            </p>
          )}
          {passwordsMismatch && (
            <p className="text-[11px] text-destructive">
              {language === "kh" ? "ពាក្យសម្ងាត់មិនត្រូវគ្នាទេ" : "Passwords do not match"}
            </p>
          )}
        </div>

        <label className="flex items-start gap-2.5 rounded-xl border border-border/80 bg-secondary/30 px-3 py-2.5 cursor-pointer select-none">
          <input
            id="register-remember-me"
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            disabled={submitting}
            className="mt-0.5 h-4 w-4 rounded border-border accent-primary cursor-pointer"
          />
          <span className="flex flex-col leading-snug">
            <span className="text-xs font-medium text-foreground">
              {language === "kh" ? "រក្សាការចូលគណនី (២៤ ម៉ោង)" : "Keep me signed in (24 hours)"}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {language === "kh"
                ? "បើមិនជ្រើសទេ ប្រព័ន្ធនឹងចាកចេញស្វ័យប្រវត្តិពេលអ្នកបិទកម្មវិធីរុករក។"
                : "Unchecked: signs out automatically when you close the browser."}
            </span>
          </span>
        </label>

        <Button
          type="submit"
          disabled={submitting}
          className="w-full h-11 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-medium gap-2 cursor-pointer"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{language === "kh" ? "កំពុងបង្កើតគណនី..." : "Creating account..."}</span>
            </>
          ) : (
            <>
              <UserPlus className="w-4 h-4" />
              <span>{language === "kh" ? "បង្កើតគណនី" : "Create Account"}</span>
            </>
          )}
        </Button>

        <p className="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />
          <span>
            {language === "kh"
              ? "ការបកប្រែកាមេរ៉ាផ្ញើតែចំណុចកូអរដោណេអនាមិកប៉ុណ្ណោះ។"
              : "Privacy-first: camera video stays on your device."}
          </span>
        </p>
      </form>

      <div className="mt-5 pt-4 border-t border-border text-center">
        <p className="text-sm text-muted-foreground">
          {language === "kh" ? "មានគណនីរួចហើយមែនទេ?" : "Already have an account?"}{" "}
          <Link
            href={`/login${redirectPath !== "/dashboard" ? `?redirect=${encodeURIComponent(redirectPath)}` : ""}`}
            className="font-medium text-primary hover:underline"
          >
            {language === "kh" ? "ចូលគណនី" : "Sign in"}
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[85vh] flex items-center justify-center p-4">
          <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        </div>
      }
    >
      <RegisterContent />
    </Suspense>
  );
}
