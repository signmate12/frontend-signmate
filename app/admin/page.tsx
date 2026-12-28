"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, Shield, Loader2 } from "lucide-react";
import { useAuth } from "@/app/auth-provider";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { AdminPortalSuite } from "@/components/admin-portal-suite";

export default function AdminPage() {
  const { isReady, isAuthenticated, user, profile, token, login } = useAuth();
  const { language } = useLanguage();

  const roles = useMemo(() => {
    const collected = [
      ...(Array.isArray(profile?.roles) ? profile.roles : []),
      ...(Array.isArray(user?.realm_access?.roles) ? user.realm_access.roles : []),
      ...(Array.isArray(user?.resource_access?.["signmate-web"]?.roles) ? user.resource_access["signmate-web"].roles : []),
      ...(profile?.primaryRole ? [profile.primaryRole] : []),
    ];
    return Array.from(new Set(collected.map((r) => String(r).trim().toLowerCase())));
  }, [profile, user]);

  const isAdmin = roles.includes("admin");

  if (!isReady) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="w-7 h-7 animate-spin text-primary" />
          <span className="text-xs font-medium">
            {language === "kh" ? "កំពុងផ្ទៀងផ្ទាត់សិទ្ធិ..." : "Verifying administrator access..."}
          </span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 bg-background">
        <div className="max-w-md w-full p-8 rounded-2xl bg-card border border-border text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto border border-primary/20">
            <Shield className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            {language === "kh" ? "ទាមទារការចូលគណនី" : "Authentication Required"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {language === "kh"
              ? "សូមចូលគណនីជាអ្នកគ្រប់គ្រងដើម្បីចូលប្រើផ្ទាំងរដ្ឋបាលនេះ"
              : "Please sign in with administrator credentials to access the governance console."}
          </p>
          <Button
            onClick={() => login()}
            className="w-full h-10 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-sm cursor-pointer"
          >
            {language === "kh" ? "ចូលគណនីឥឡូវនេះ" : "Sign In Now"}
          </Button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 bg-background">
        <div className="max-w-md w-full p-8 rounded-2xl bg-card border border-border text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto border border-destructive/20">
            <Shield className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            {language === "kh" ? "គ្មានសិទ្ធិចូលប្រើប្រាស់" : "Access Restricted"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {language === "kh"
              ? "គណនីរបស់អ្នកមិនមានតួនាទីជាអ្នកគ្រប់គ្រង (Admin) ទេ។"
              : "Your current account is authenticated but lacks required administrative privileges."}
          </p>
          <Button
            asChild
            variant="outline"
            className="w-full h-10 rounded-xl text-sm font-medium border-border"
          >
            <Link href="/dashboard">
              ← {language === "kh" ? "ត្រឡប់ទៅផ្ទាំងគ្រប់គ្រង" : "Return to Dashboard"}
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-background text-foreground">
      {/* Clean Sticky Admin Sub-Header */}
      <header className="sticky top-16 z-30 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="rounded-lg text-xs text-muted-foreground hover:text-foreground gap-1.5 h-8 px-2.5"
            >
              <Link href="/dashboard">
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{language === "kh" ? "ផ្ទាំងគ្រប់គ្រង" : "Dashboard"}</span>
              </Link>
            </Button>
            <div className="h-4 w-px bg-border" />
            <span className="text-xs font-medium text-muted-foreground">
              {language === "kh" ? "ផ្ទាំងគ្រប់គ្រងប្រព័ន្ធ SignMate" : "SignMate Admin Console"}
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-primary/10 border border-primary/20 text-primary">
            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
            <span>{language === "kh" ? "អ្នកគ្រប់គ្រង" : "Admin Verified"}</span>
          </span>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AdminPortalSuite token={token} />
      </div>
    </div>
  );
}
