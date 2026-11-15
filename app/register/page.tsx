"use client";

import { Suspense, useEffect } from "react";
import { sanitizeRedirectPath } from "@/lib/keycloak";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Hand, Loader2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/app/auth-provider";
import { useLanguage } from "@/components/language-provider";

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isReady, isAuthenticated, register } = useAuth();
  const { language } = useLanguage();

  const redirectPath = sanitizeRedirectPath(searchParams.get("redirect"));

  useEffect(() => {
    if (!isReady) return;

    if (isAuthenticated) {
      router.replace(redirectPath);
      return;
    }

    const redirectUri = window.location.origin + redirectPath;
    register({ redirectUri }).catch(() => undefined);
  }, [isReady, isAuthenticated, register, router, redirectPath]);

  const handleManualRegister = () => {
    const redirectUri = window.location.origin + redirectPath;
    register({ redirectUri });
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center p-4 sm:p-6">
      <Card className="w-full max-w-md border-border/80 bg-card/80 backdrop-blur-xl shadow-2xl rounded-2xl overflow-hidden text-center">
        <CardContent className="pt-10 pb-8 px-6 sm:px-8 flex flex-col items-center">
          <div className="p-3 rounded-2xl bg-primary/10 border border-primary/20 mb-4 animate-pulse">
            <Hand className="h-8 w-8 text-primary" />
          </div>

          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-2">
            {language === "kh" ? "កំពុងភ្ជាប់ទៅកាន់ទម្រង់ចុះឈ្មោះ" : "Connecting to SignMate"}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mb-6 max-w-xs leading-relaxed">
            {language === "kh"
              ? "សូមរង់ចាំបន្តិច ប្រព័ន្ធកំពុងនាំលោកអ្នកទៅកាន់ទំព័រចុះឈ្មោះគណនីថ្មី..."
              : "Routing you securely to the SignMate registration portal..."}
          </p>

          <div className="flex items-center gap-2.5 text-xs text-primary font-medium mb-6 px-4 py-2 rounded-full bg-primary/10 border border-primary/20">
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            <span>{language === "kh" ? "កំពុងដំណើរការ..." : "Redirecting to Registration..."}</span>
          </div>

          <div className="w-full space-y-2.5 pt-4 border-t border-border/60">
            <Button
              onClick={handleManualRegister}
              className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-semibold shadow-md gap-2"
            >
              <UserPlus className="w-4 h-4" />
              <span>{language === "kh" ? "ចុចទីនេះប្រសិនបើមិនបានបញ្ជូន" : "Click here if not redirected"}</span>
            </Button>
            <Button
              asChild
              variant="outline"
              className="w-full h-10 rounded-xl border-border hover:bg-secondary text-xs"
            >
              <Link href="/">
                {language === "kh" ? "ត្រឡប់ទៅទំព័រដើម" : "Back to Home"}
              </Link>
            </Button>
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
