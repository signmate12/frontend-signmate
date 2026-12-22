"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import { sanitizeRedirectPath } from "@/lib/keycloak";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertCircle, Eye, EyeOff, Hand, Loader2, Lock, LogIn, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/app/auth-provider";
import { useLanguage } from "@/components/language-provider";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { authMode, isReady, isAuthenticated, login, loginWithCredentials } = useAuth();
  const { language } = useLanguage();

  const redirectPath = sanitizeRedirectPath(searchParams.get("redirect"));
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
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
      login({ redirectUri }).catch(() => undefined);
    }
  }, [authMode, isReady, isAuthenticated, login, router, redirectPath]);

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
      await loginWithCredentials(identifier.trim(), password);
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

  if (authMode === "keycloak") {
    return (
      <div className="min-h-[85vh] flex items-center justify-center p-4 sm:p-6">
        <Card className="w-full max-w-md border-border bg-card shadow-sm rounded-2xl overflow-hidden text-center">
          <CardContent className="pt-10 pb-8 px-6 sm:px-8 flex flex-col items-center">
            <div className="p-3 rounded-2xl bg-primary/10 border border-primary/20 mb-4 animate-pulse">
              <Hand className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground mb-2">
              {language === "kh" ? "កំពុងភ្ជាប់ទៅកាន់ទំព័រចូលគណនី" : "Connecting to SignMate"}
            </h1>
            <div className="flex items-center gap-2.5 text-xs text-primary font-medium mb-6 px-4 py-2 rounded-full bg-primary/10 border border-primary/20">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span>{language === "kh" ? "កំពុងដំណើរការ..." : "Redirecting to Sign In..."}</span>
            </div>
            <Button
              onClick={() => login({ redirectUri: window.location.origin + redirectPath })}
              className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-medium gap-2"
            >
              <LogIn className="w-4 h-4" />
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
          <div className="flex flex-col items-center text-center mb-7">
            <div className="h-12 w-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-4">
              <Hand className="h-6 w-6 text-primary" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {language === "kh" ? "ចូលគណនី SignMate" : "Sign in to SignMate"}
            </h1>
            <p className="text-sm text-muted-foreground mt-1.5">
              {language === "kh"
                ? "បន្តការបកប្រែភាសាសញ្ញាខ្មែរ និងស្ទូឌីយោរួមចំណែករបស់អ្នក"
                : "Continue to your Khmer Sign Language workspace"}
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
                  placeholder={language === "kh" ? "you@example.com" : "you@example.com"}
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
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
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

          <div className="mt-6 pt-5 border-t border-border text-center space-y-3">
            <p className="text-sm text-muted-foreground">
              {language === "kh" ? "មិនទាន់មានគណនីមែនទេ?" : "Don't have an account?"}{" "}
              <Link
                href={`/register${redirectPath !== "/dashboard" ? `?redirect=${encodeURIComponent(redirectPath)}` : ""}`}
                className="font-medium text-primary hover:underline"
              >
                {language === "kh" ? "បង្កើតគណនីថ្មី" : "Create one"}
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
