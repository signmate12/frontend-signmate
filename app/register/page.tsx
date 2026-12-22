"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import { sanitizeRedirectPath } from "@/lib/keycloak";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertCircle, AtSign, Eye, EyeOff, Hand, Loader2, Lock, Mail, User, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/app/auth-provider";
import { useLanguage } from "@/components/language-provider";

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { authMode, isReady, isAuthenticated, register, registerWithCredentials } = useAuth();
  const { language } = useLanguage();

  const redirectPath = sanitizeRedirectPath(searchParams.get("redirect"));
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isReady) return;
    if (isAuthenticated) {
      router.replace(redirectPath);
      return;
    }
    if (authMode === "keycloak") {
      const redirectUri = window.location.origin + redirectPath;
      register({ redirectUri }).catch(() => undefined);
    }
  }, [authMode, isReady, isAuthenticated, register, router, redirectPath]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError(language === "kh" ? "សូមបញ្ចូលអ៊ីមែលរបស់អ្នក។" : "Please enter your email address.");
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
        username: username.trim() || undefined,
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

  if (authMode === "keycloak") {
    return (
      <div className="min-h-[85vh] flex items-center justify-center p-4 sm:p-6">
        <Card className="w-full max-w-md border-border bg-card shadow-sm rounded-2xl overflow-hidden text-center">
          <CardContent className="pt-10 pb-8 px-6 sm:px-8 flex flex-col items-center">
            <div className="p-3 rounded-2xl bg-primary/10 border border-primary/20 mb-4 animate-pulse">
              <Hand className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground mb-2">
              {language === "kh" ? "កំពុងភ្ជាប់ទៅកាន់ទម្រង់ចុះឈ្មោះ" : "Connecting to SignMate"}
            </h1>
            <div className="flex items-center gap-2.5 text-xs text-primary font-medium mb-6 px-4 py-2 rounded-full bg-primary/10 border border-primary/20">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span>{language === "kh" ? "កំពុងដំណើរការ..." : "Redirecting to Registration..."}</span>
            </div>
            <Button
              onClick={() => register({ redirectUri: window.location.origin + redirectPath })}
              className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-medium gap-2"
            >
              <UserPlus className="w-4 h-4" />
              <span>{language === "kh" ? "ចុចទីនេះប្រសិនបើមិនបានបញ្ជូន" : "Click here if not redirected"}</span>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-[85vh] flex items-center justify-center p-4 sm:p-6 bg-background">
      <Card className="w-full max-w-md border-border bg-card shadow-sm rounded-2xl overflow-hidden">
        <CardContent className="pt-8 pb-8 px-6 sm:px-8">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="h-12 w-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-4">
              <Hand className="h-6 w-6 text-primary" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {language === "kh" ? "បង្កើតគណនី SignMate" : "Create your SignMate account"}
            </h1>
            <p className="text-sm text-muted-foreground mt-1.5">
              {language === "kh"
                ? "ចូលរួមបកប្រែ និងរួមចំណែកពង្រីកភាសាសញ្ញាខ្មែរ"
                : "Join the Khmer Sign Language translation & contribution community"}
            </p>
          </div>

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
            </div>

            <div className="space-y-1.5">
              <label htmlFor="register-password" className="text-xs font-medium text-foreground">
                {language === "kh" ? "ពាក្យសម្ងាត់ (យ៉ាងតិច ៨ តួអក្សរ)" : "Password (min 8 characters)"}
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
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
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
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-medium gap-2 mt-2"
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
          </form>

          <div className="mt-6 pt-5 border-t border-border text-center space-y-3">
            <p className="text-sm text-muted-foreground">
              {language === "kh" ? "មានគណនីរួចហើយមែនទេ?" : "Already have an account?"}{" "}
              <Link
                href={`/login${redirectPath !== "/dashboard" ? `?redirect=${encodeURIComponent(redirectPath)}` : ""}`}
                className="font-medium text-primary hover:underline"
              >
                {language === "kh" ? "ចូលគណនី" : "Sign in"}
              </Link>
            </p>
            <Link
              href="/"
              className="inline-block text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              {language === "kh" ? "← ត្រឡប់ទៅទំព័រដើម" : "← Back to Home"}
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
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
