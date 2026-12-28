"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import { sanitizeRedirectPath } from "@/lib/local-auth";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, Lock, LogIn, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthShell } from "@/components/auth-shell";
import { useAuth } from "@/app/auth-provider";
import { useLanguage } from "@/components/language-provider";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isReady, isAuthenticated, loginWithCredentials } = useAuth();
  const { language } = useLanguage();

  const redirectPath = sanitizeRedirectPath(searchParams.get("redirect"));
  const reason = searchParams.get("reason");
  const loggedOut = searchParams.get("logged_out") === "1";

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!identifier.trim() || !password) {
      setError(
        language === "kh"
          ? "សូមបញ្ចូលអ៊ីមែល ឬឈ្មោះអ្នកប្រើប្រាស់ និងពាក្យសម្ងាត់។"
          : "Please enter your email or username and password."
      );
      return;
    }

    setSubmitting(true);
    try {
      await loginWithCredentials(identifier.trim(), password, rememberMe);
      router.replace(redirectPath);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : language === "kh"
            ? "ការចូលគណនីមិនជោគជ័យ។ សូមពិនិត្យព័ត៌មានឡើងវិញ។"
            : "Sign in failed. Please check your credentials."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      activeTab="login"
      redirectPath={redirectPath}
      title={language === "kh" ? "ស្វាគមន៍មកកាន់ SignMate" : "Welcome back"}
      subtitle={
        language === "kh"
          ? "ចូលគណនីដើម្បីបន្តការបកប្រែភាសាសញ្ញាខ្មែររបស់អ្នក"
          : "Sign in to continue to your Khmer Sign Language workspace."
      }
    >
      {reason === "session_expired" && !error && (
        <div
          role="status"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-3 text-xs text-amber-800 dark:text-amber-300"
        >
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>
            {language === "kh"
              ? "សម័យកាលប្រើប្រាស់របស់អ្នកបានផុតកំណត់ហើយ។ សូមចូលគណនីម្តងទៀត។"
              : "Your session has expired. Please sign in again."}
          </span>
        </div>
      )}

      {loggedOut && !error && reason !== "session_expired" && (
        <div
          role="status"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-primary/25 bg-primary/8 px-3.5 py-3 text-xs text-primary"
        >
          <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
          <span>
            {language === "kh"
              ? "អ្នកបានចាកចេញពីគណនីដោយសុវត្ថិភាព។"
              : "You have been signed out safely."}
          </span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 px-3.5 py-3 text-sm text-destructive"
        >
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="login-identifier" className="text-xs font-medium text-foreground">
            {language === "kh" ? "អ៊ីមែល ឬឈ្មោះអ្នកប្រើប្រាស់" : "Email or Username"}
          </label>
          <div className="relative">
            <Mail className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              id="login-identifier"
              type="text"
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="you@example.com"
              className="h-11 pl-9 rounded-xl border-border bg-background"
              disabled={submitting}
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="login-password" className="text-xs font-medium text-foreground">
            {language === "kh" ? "ពាក្យសម្ងាត់" : "Password"}
          </label>
          <div className="relative">
            <Lock className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="h-11 pl-9 pr-10 rounded-xl border-border bg-background"
              disabled={submitting}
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
        </div>

        <label className="flex items-start gap-2.5 rounded-xl border border-border/80 bg-secondary/30 px-3 py-2.5 cursor-pointer select-none">
          <input
            id="login-remember-me"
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
              <span>{language === "kh" ? "កំពុងចូល..." : "Signing in..."}</span>
            </>
          ) : (
            <>
              <LogIn className="w-4 h-4" />
              <span>{language === "kh" ? "ចូលគណនី" : "Sign In"}</span>
            </>
          )}
        </Button>
      </form>

      <div className="mt-6 pt-5 border-t border-border text-center">
        <p className="text-sm text-muted-foreground">
          {language === "kh" ? "មិនទាន់មានគណនីមែនទេ?" : "New to SignMate?"}{" "}
          <Link
            href={`/register${redirectPath !== "/dashboard" ? `?redirect=${encodeURIComponent(redirectPath)}` : ""}`}
            className="font-medium text-primary hover:underline"
          >
            {language === "kh" ? "បង្កើតគណនីថ្មី" : "Create an account"}
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[85vh] flex items-center justify-center p-4">
          <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
